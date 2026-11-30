import { useEffect, useState } from "react";

const visionTasksVersion = "1.2.3";
const visionWasmUrl = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${visionTasksVersion}/wasm`;
const selfieModelUrl =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/1/selfie_segmenter.tflite";

type BackgroundRemovalState = {
  enabled: boolean;
  loading: boolean;
  error: string | null;
  stream: MediaStream | null;
  setEnabled: (enabled: boolean) => void;
};

export function useLdrBackgroundRemoval(
  sourceStream: MediaStream | null
): BackgroundRemovalState {
  const [enabled, setEnabled] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [processedStream, setProcessedStream] = useState<MediaStream | null>(
    null
  );

  useEffect(() => {
    if (!sourceStream || !enabled) {
      setProcessedStream(null);
      setLoading(false);
      return;
    }

    let active = true;
    let animationFrame = 0;
    let segmenter: import("@mediapipe/tasks-vision").ImageSegmenter | null =
      null;
    let canvasStream: MediaStream | null = null;
    let frameVideo: HTMLVideoElement | null = null;
    let failed = false;

    const fail = (reason: unknown) => {
      if (!active || failed) return;
      failed = true;
      setError(
        reason instanceof Error
          ? `Penghapus latar tidak tersedia: ${reason.message}`
          : "Penghapus latar tidak tersedia. Coba lagi atau gunakan kamera biasa."
      );
      setLoading(false);
      setEnabled(false);
    };

    setError(null);
    setLoading(true);

    void (async () => {
      const { FilesetResolver, ImageSegmenter } = await import(
        "@mediapipe/tasks-vision"
      );
      const vision = await FilesetResolver.forVisionTasks(visionWasmUrl);
      segmenter = await ImageSegmenter.createFromOptions(vision, {
        baseOptions: { modelAssetPath: selfieModelUrl },
        runningMode: "VIDEO",
        outputConfidenceMasks: true,
      });

      if (!active) {
        segmenter.close();
        return;
      }

      const personIndex = segmenter
        .getLabels()
        .findIndex((label) => /person|human|selfie/i.test(label));
      if (personIndex < 0) {
        throw new Error("Model segmentasi tidak menyediakan label manusia.");
      }

      frameVideo = document.createElement("video");
      frameVideo.muted = true;
      frameVideo.playsInline = true;
      frameVideo.srcObject = sourceStream;
      await frameVideo.play();
      if (!active) {
        segmenter.close();
        return;
      }

      const outputCanvas = document.createElement("canvas");
      const subjectCanvas = document.createElement("canvas");
      const maskCanvas = document.createElement("canvas");
      outputCanvas.width = subjectCanvas.width = 640;
      outputCanvas.height = subjectCanvas.height = 360;

      const outputContext = outputCanvas.getContext("2d");
      const subjectContext = subjectCanvas.getContext("2d");
      const maskContext = maskCanvas.getContext("2d");
      if (!outputContext || !subjectContext || !maskContext) {
        throw new Error("Canvas tidak didukung oleh browser ini.");
      }

      canvasStream = outputCanvas.captureStream(24);
      const processed = new MediaStream([
        ...canvasStream.getVideoTracks(),
        ...sourceStream.getAudioTracks(),
      ]);
      setProcessedStream(processed);
      setLoading(false);

      const render = () => {
        if (!active || failed || !segmenter || !frameVideo) return;
        const currentVideo = frameVideo;
        if (currentVideo.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          try {
            segmenter.segmentForVideo(
              currentVideo,
              performance.now(),
              (result) => {
                if (!active || failed) {
                  result.close();
                  return;
                }

                try {
                  const personMask = result.confidenceMasks?.[personIndex];
                  if (!personMask) {
                    throw new Error("Mask wajah tidak dapat dibuat.");
                  }
                  const confidence = personMask.getAsFloat32Array();
                  if (
                    maskCanvas.width !== personMask.width ||
                    maskCanvas.height !== personMask.height
                  ) {
                    maskCanvas.width = personMask.width;
                    maskCanvas.height = personMask.height;
                  }

                  const maskPixels = maskContext.createImageData(
                    personMask.width,
                    personMask.height
                  );
                  for (let index = 0; index < confidence.length; index += 1) {
                    const alpha = Math.round(
                      Math.max(0, Math.min(1, (confidence[index] - 0.18) / 0.55)) *
                        255
                    );
                    const offset = index * 4;
                    maskPixels.data[offset] = 255;
                    maskPixels.data[offset + 1] = 255;
                    maskPixels.data[offset + 2] = 255;
                    maskPixels.data[offset + 3] = alpha;
                  }
                  maskContext.putImageData(maskPixels, 0, 0);

                  subjectContext.clearRect(0, 0, 640, 360);
                  subjectContext.drawImage(currentVideo, 0, 0, 640, 360);
                  subjectContext.globalCompositeOperation = "destination-in";
                  subjectContext.drawImage(maskCanvas, 0, 0, 640, 360);
                  subjectContext.globalCompositeOperation = "source-over";

                  const background = outputContext.createLinearGradient(
                    0,
                    0,
                    640,
                    360
                  );
                  background.addColorStop(0, "#f7e5df");
                  background.addColorStop(1, "#e4dff1");
                  outputContext.fillStyle = background;
                  outputContext.fillRect(0, 0, 640, 360);
                  outputContext.drawImage(subjectCanvas, 0, 0);
                } catch (reason) {
                  fail(reason);
                } finally {
                  result.close();
                }
              }
            );
          } catch (reason) {
            fail(reason);
          }
        }
        animationFrame = window.requestAnimationFrame(render);
      };

      render();
    })().catch(fail);

    return () => {
      active = false;
      window.cancelAnimationFrame(animationFrame);
      segmenter?.close();
      canvasStream?.getTracks().forEach((track) => track.stop());
      if (frameVideo) {
        frameVideo.pause();
        frameVideo.srcObject = null;
      }
    };
  }, [enabled, sourceStream]);

  return {
    enabled,
    loading,
    error,
    stream: enabled ? processedStream ?? sourceStream : sourceStream,
    setEnabled: (nextEnabled) => {
      setError(null);
      setEnabled(nextEnabled);
    },
  };
}
