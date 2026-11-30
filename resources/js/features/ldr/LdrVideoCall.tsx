import { useEffect, useRef, useState } from "react";
import { router } from "@inertiajs/react";
import {
  Camera,
  Mic,
  MicOff,
  Sparkles,
  UsersRound,
  Video,
  VideoOff,
} from "lucide-react";
import { everydayFrames, type Frame } from "../../data/everydayFrames";
import { specialFrames } from "../../pages/Booth";
import {
  drawPhotoEffect,
  getCssFilter,
  photoEffects,
  photoFilters,
  type PhotoEffectId,
  type PhotoFilterId,
} from "../../utils/photoEffects";
import { cameraAccessError } from "../../utils/cameraAccess";
import { useLdrBackgroundRemoval } from "./useLdrBackgroundRemoval";

type LdrCallRoom = {
  code: string;
  status: "open" | "closed" | "expired";
  isHost: boolean;
  signalUrl: string;
  signalStoreUrl: string;
  uploadUrl: string;
  members: { id: number; nickname: string; isHost: boolean }[];
};

type Signal = {
  id: number;
  type: "offer" | "answer" | "candidate";
  payload: RTCSessionDescriptionInit | RTCIceCandidateInit;
};

type SignalResponse = {
  callId: string | null;
  signals: Signal[];
};

type LdrVideoCallProps = {
  room: LdrCallRoom;
  stream: MediaStream | null;
  onStreamChange: (stream: MediaStream | null) => void;
};

const frames: Frame[] = [...everydayFrames, ...specialFrames];

function csrfToken(): string {
  const cookie = document.cookie
    .split("; ")
    .find((value) => value.startsWith("XSRF-TOKEN="));
  if (!cookie) {
    throw new Error("Sesi keamanan tidak ditemukan. Muat ulang halaman.");
  }

  return decodeURIComponent(cookie.slice("XSRF-TOKEN=".length));
}

async function waitForIceGathering(peer: RTCPeerConnection): Promise<void> {
  if (peer.iceGatheringState === "complete") return;

  await new Promise<void>((resolve) => {
    const finish = () => {
      window.clearTimeout(timeout);
      peer.removeEventListener("icegatheringstatechange", onStateChange);
      resolve();
    };
    const onStateChange = () => {
      if (peer.iceGatheringState === "complete") finish();
    };
    const timeout = window.setTimeout(finish, 10000);

    peer.addEventListener("icegatheringstatechange", onStateChange);
  });
}

async function sendSignal(
  url: string,
  callId: string,
  type: "offer" | "answer",
  description: RTCSessionDescription | null
): Promise<void> {
  if (!description) throw new Error("Deskripsi panggilan tidak tersedia.");

  const response = await fetch(url, {
    method: "POST",
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-Requested-With": "XMLHttpRequest",
      "X-XSRF-TOKEN": csrfToken(),
    },
    body: JSON.stringify({
      call_id: callId,
      type,
      payload: {
        type: description.type,
        sdp: description.sdp,
      },
    }),
  });

  if (!response.ok) {
    throw new Error(
      response.status === 409
        ? "Panggilan sudah berubah. Coba muat ulang room."
        : "Sinyal panggilan gagal dikirim."
    );
  }
}

async function readSignals(
  url: string,
  callId: string | null,
  after: number
): Promise<SignalResponse> {
  const endpoint = new URL(url, window.location.origin);
  if (callId) endpoint.searchParams.set("call_id", callId);
  endpoint.searchParams.set("after", String(after));

  const response = await fetch(endpoint, {
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
    },
  });
  if (!response.ok) {
    throw new Error("Koneksi panggilan terputus. Memeriksa ulang...");
  }

  return (await response.json()) as SignalResponse;
}

function drawCover(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  x: number,
  y: number,
  width: number,
  height: number,
  mirror = false
): void {
  const sourceWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLCanvasElement
        ? source.width
        : 0;
  const sourceHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLCanvasElement
        ? source.height
        : 0;
  if (!sourceWidth || !sourceHeight) {
    throw new Error("Kamera belum siap untuk mengambil foto.");
  }

  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  const drawX = x + (width - drawWidth) / 2;
  const drawY = y + (height - drawHeight) / 2;

  context.save();
  if (mirror) {
    context.translate(x * 2 + width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(source, drawX, drawY, drawWidth, drawHeight);
  context.restore();
}

async function makePhoto(
  localVideo: HTMLVideoElement,
  remoteVideo: HTMLVideoElement,
  frame: Frame,
  filterId: PhotoFilterId,
  effectId: PhotoEffectId
): Promise<Blob> {
  if (localVideo.readyState < 2 || remoteVideo.readyState < 2) {
    throw new Error("Tunggu sampai kamera pasangan tampil sebelum memotret.");
  }

  const photo = document.createElement("canvas");
  photo.width = 1280;
  photo.height = 720;
  const context = photo.getContext("2d");
  if (!context) throw new Error("Foto tidak bisa dibuat oleh browser ini.");

  context.filter = getCssFilter(filterId, 80);
  drawCover(context, localVideo, 0, 0, 640, 720, true);
  drawCover(context, remoteVideo, 640, 0, 640, 720);
  context.filter = "none";
  drawPhotoEffect(context, photo.width, photo.height, effectId);

  let output = photo;
  if (frame.image) {
    const overlay = new Image();
    overlay.src = frame.image;
    await overlay.decode();

    const framed = document.createElement("canvas");
    framed.width = overlay.naturalWidth;
    framed.height = overlay.naturalHeight;
    const frameContext = framed.getContext("2d");
    if (!frameContext) throw new Error("Bingkai foto tidak bisa dibuat.");

    frameContext.fillStyle = frame.background;
    frameContext.fillRect(0, 0, framed.width, framed.height);
    const slots = frame.photoSlots?.length
      ? frame.photoSlots
      : [{ x: 24, y: 24, width: framed.width - 48, height: framed.height - 48 }];
    for (const slot of slots) {
      drawCover(
        frameContext,
        photo,
        slot.x,
        slot.y,
        slot.width,
        slot.height
      );
    }
    frameContext.drawImage(overlay, 0, 0);
    output = framed;
  } else {
    const framed = document.createElement("canvas");
    framed.width = 1280;
    framed.height = 820;
    const frameContext = framed.getContext("2d");
    if (!frameContext) throw new Error("Bingkai foto tidak bisa dibuat.");
    frameContext.fillStyle = frame.background;
    frameContext.fillRect(0, 0, framed.width, framed.height);
    frameContext.drawImage(photo, 24, 24, 1232, 720);
    frameContext.fillStyle = frame.accent;
    frameContext.fillRect(24, 760, 1232, 8);
    frameContext.fillStyle = frame.textColor;
    frameContext.font = "bold 28px sans-serif";
    frameContext.textAlign = "center";
    frameContext.fillText("FOTOSKUY · LDR", 640, 800);
    output = framed;
  }

  const blob = await new Promise<Blob>((resolve, reject) => {
    output.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error("Foto gagal diekspor."));
    }, "image/jpeg", 0.92);
  });

  return blob;
}

export function LdrCameraPreview({
  stream,
  onStreamChange,
}: Pick<LdrVideoCallProps, "stream" | "onStreamChange">) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (videoRef.current) videoRef.current.srcObject = stream;
  }, [stream]);

  const startPreview = async () => {
    setStarting(true);
    setError(null);
    try {
      if (!window.isSecureContext) {
        throw new Error(
          "Kamera perlu HTTPS atau localhost. Buka aplikasi melalui localhost atau alamat HTTPS."
        );
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Browser tidak mendukung kamera. Gunakan Chrome, Edge, atau Firefox versi terbaru."
        );
      }
      onStreamChange(
        await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: "user" },
        })
      );
    } catch (reason) {
      setError(cameraAccessError(reason));
    } finally {
      setStarting(false);
    }
  };

  return (
    <div className="mt-8 rounded-[24px] border-2 border-[#171717] bg-white/90 p-5 shadow-[4px_4px_0_#171717] sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-black tracking-[0.18em] text-[#9D3039]">
            SEBELUM MULAI
          </p>
          <h2 className="mt-1 text-xl font-black">Cek kamera dan mikrofon</h2>
          <p className="mt-1 text-sm text-[#242424]/60">
            Pratinjau ini opsional. Izin kamera juga bisa diberikan nanti di room.
          </p>
        </div>
        {stream ? (
          <button
            type="button"
            onClick={() => onStreamChange(null)}
            className="rounded-full border-2 border-[#171717] bg-[#F8DDE0] px-4 py-2 text-sm font-bold text-[#9D3039] shadow-[2px_2px_0_#171717]"
          >
            Matikan pratinjau
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void startPreview()}
            disabled={starting}
            className="rounded-full border-2 border-[#171717] bg-[#E53946] px-4 py-2 text-sm font-bold text-white shadow-[2px_2px_0_#171717] disabled:opacity-50"
          >
            {starting ? "Meminta izin..." : "Aktifkan pratinjau"}
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#8F242D]">
          {error}
        </p>
      )}
      {stream && (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="mt-4 aspect-video w-full max-w-xl rounded-2xl bg-[#242424] object-cover"
        />
      )}
    </div>
  );
}

export default function LdrVideoCall({
  room,
  stream,
  onStreamChange,
}: LdrVideoCallProps) {
  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const photoPreviewRef = useRef<HTMLCanvasElement>(null);
  const remoteStreamRef = useRef<MediaStream | null>(null);
  const [remoteReady, setRemoteReady] = useState(false);
  const [callStatus, setCallStatus] = useState("Siapkan kamera untuk memulai panggilan.");
  const [callError, setCallError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(true);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [selectedFrame, setSelectedFrame] = useState<Frame>(everydayFrames[0]);
  const [filterId, setFilterId] = useState<PhotoFilterId>("original");
  const [effectId, setEffectId] = useState<PhotoEffectId>("none");
  const [capturing, setCapturing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const {
    enabled: backgroundRemovalEnabled,
    loading: backgroundRemovalLoading,
    error: backgroundRemovalError,
    stream: outgoingStream,
    setEnabled: setBackgroundRemovalEnabled,
  } = useLdrBackgroundRemoval(stream);
  const localMember = room.members.find((member) => member.isHost === room.isHost);
  const remoteMember = room.members.find((member) => member.isHost !== room.isHost);

  useEffect(() => {
    if (localVideoRef.current) localVideoRef.current.srcObject = outgoingStream;
  }, [outgoingStream]);

  useEffect(() => {
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = remoteStreamRef.current;
    }
  }, [remoteReady]);

  useEffect(() => {
    let active = true;
    let timer: number | undefined;
    const canvas = photoPreviewRef.current;
    const photo = document.createElement("canvas");
    photo.width = 640;
    photo.height = 360;
    const photoContext = photo.getContext("2d");
    const frameImage = selectedFrame.image ? new Image() : null;
    if (frameImage && selectedFrame.image) frameImage.src = selectedFrame.image;

    const drawPreview = () => {
      if (!active || !canvas || !photoContext) return;

      photoContext.fillStyle = "#2b2d34";
      photoContext.fillRect(0, 0, photo.width, photo.height);
      const localVideo = localVideoRef.current;
      const remoteVideo = remoteVideoRef.current;
      photoContext.filter = localFilter;
      if (localVideo && localVideo.readyState >= 2 && localVideo.videoWidth) {
        drawCover(photoContext, localVideo, 0, 0, 320, 360, true);
      } else {
        photoContext.filter = "none";
        photoContext.fillStyle = "#34363e";
        photoContext.fillRect(0, 0, 320, 360);
        photoContext.fillStyle = "#ffffff";
        photoContext.font = "600 18px sans-serif";
        photoContext.textAlign = "center";
        photoContext.fillText("Kamu", 160, 185);
      }
      photoContext.filter = localFilter;
      if (remoteVideo && remoteVideo.readyState >= 2 && remoteVideo.videoWidth) {
        drawCover(photoContext, remoteVideo, 320, 0, 320, 360);
      } else {
        photoContext.filter = "none";
        photoContext.fillStyle = "#41434b";
        photoContext.fillRect(320, 0, 320, 360);
        photoContext.fillStyle = "#ffffff";
        photoContext.font = "600 18px sans-serif";
        photoContext.textAlign = "center";
        photoContext.fillText("Pasangan", 480, 185);
      }
      photoContext.filter = "none";

      const frameWidth = 640;
      const frameHeight =
        frameImage?.complete && frameImage.naturalWidth
          ? Math.round(
              frameWidth * (frameImage.naturalHeight / frameImage.naturalWidth)
            )
          : 410;
      if (canvas.width !== frameWidth || canvas.height !== frameHeight) {
        canvas.width = frameWidth;
        canvas.height = frameHeight;
      }

      const context = canvas.getContext("2d");
      if (!context) return;
      context.fillStyle = selectedFrame.background;
      context.fillRect(0, 0, frameWidth, frameHeight);

      if (frameImage?.complete && frameImage.naturalWidth) {
        const scale = frameWidth / frameImage.naturalWidth;
        const slots = selectedFrame.photoSlots?.length
          ? selectedFrame.photoSlots
          : [
              {
                x: 24,
                y: 24,
                width: frameImage.naturalWidth - 48,
                height: frameImage.naturalHeight - 48,
              },
            ];
        for (const slot of slots) {
          drawCover(
            context,
            photo,
            slot.x * scale,
            slot.y * scale,
            slot.width * scale,
            slot.height * scale
          );
        }
        context.drawImage(frameImage, 0, 0, frameWidth, frameHeight);
      } else {
        context.drawImage(photo, 12, 12, 616, 360);
        context.fillStyle = selectedFrame.accent;
        context.fillRect(12, 382, 616, 6);
        context.fillStyle = selectedFrame.textColor;
        context.font = "600 13px sans-serif";
        context.textAlign = "center";
        context.fillText("FOTOSKUY · LDR", 320, 402);
      }

      timer = window.setTimeout(drawPreview, 120);
    };

    drawPreview();
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [filterId, outgoingStream, remoteReady, selectedFrame, videoEnabled]);

  useEffect(() => {
    if (outgoingStream) {
      setVideoEnabled(outgoingStream.getVideoTracks().some((track) => track.enabled));
      setAudioEnabled(outgoingStream.getAudioTracks().some((track) => track.enabled));
    }
  }, [outgoingStream]);

  useEffect(() => {
    if (!outgoingStream || room.members.length < 2 || room.status !== "open") {
      setCallStatus(
        !outgoingStream
          ? "Siapkan kamera untuk memulai panggilan."
          : "Menunggu pasangan bergabung ke room."
      );
      return;
    }

    let active = true;
    let polling = false;
    let lastSignalId = 0;
    let currentCallId: string | null = null;
    let timer: number | undefined;
    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    outgoingStream
      .getTracks()
      .forEach((track) => peer.addTrack(track, outgoingStream));
    peer.ontrack = (event) => {
      remoteStreamRef.current =
        event.streams[0] ?? new MediaStream([event.track]);
      setRemoteReady(true);
    };
    peer.onconnectionstatechange = () => {
      if (!active) return;
      if (peer.connectionState === "connected") {
        setCallStatus("Panggilan tersambung.");
        setCallError(null);
      } else if (peer.connectionState === "failed") {
        setCallStatus("Koneksi gagal. Periksa jaringan atau coba lagi.");
      } else if (peer.connectionState === "disconnected") {
        setCallStatus("Koneksi terputus. Mencoba menyambungkan kembali...");
      } else if (peer.connectionState === "connecting") {
        setCallStatus("Menghubungkan kamera pasangan...");
      }
    };

    const pollSignals = async () => {
      if (polling || !active) return;
      polling = true;
      try {
        const result = await readSignals(
          room.signalUrl,
          currentCallId,
          lastSignalId
        );
        if (!active) return;
        if (result.callId && result.callId !== currentCallId) {
          currentCallId = result.callId;
          lastSignalId = 0;
        }

        for (const signal of result.signals) {
          if (signal.type === "offer" && !room.isHost) {
            await peer.setRemoteDescription(
              signal.payload as RTCSessionDescriptionInit
            );
            const answer = await peer.createAnswer();
            await peer.setLocalDescription(answer);
            await waitForIceGathering(peer);
            await sendSignal(
              room.signalStoreUrl,
              currentCallId!,
              "answer",
              peer.localDescription
            );
            setCallStatus("Menjawab panggilan dan menghubungkan kamera...");
          } else if (
            signal.type === "answer" &&
            room.isHost &&
            peer.signalingState === "have-local-offer"
          ) {
            await peer.setRemoteDescription(
              signal.payload as RTCSessionDescriptionInit
            );
          }
          lastSignalId = Math.max(lastSignalId, signal.id);
        }
      } catch (reason) {
        if (active) {
          setCallError(
            reason instanceof Error
              ? reason.message
              : "Sinyal panggilan gagal diperbarui."
          );
        }
      } finally {
        polling = false;
      }
    };

    const startPolling = () => {
      if (!active || timer !== undefined) return;
      void pollSignals();
      timer = window.setInterval(() => void pollSignals(), 1200);
    };

    if (room.isHost) {
      currentCallId = crypto.randomUUID();
      setCallStatus("Memulai panggilan...");
      void (async () => {
        try {
          const offer = await peer.createOffer();
          await peer.setLocalDescription(offer);
          await waitForIceGathering(peer);
          if (!active) return;
          await sendSignal(
            room.signalStoreUrl,
            currentCallId!,
            "offer",
            peer.localDescription
          );
          setCallStatus("Memanggil pasangan...");
        } catch (reason) {
          if (active) {
            setCallError(
              reason instanceof Error
                ? reason.message
                : "Panggilan tidak dapat dimulai."
            );
          }
        } finally {
          startPolling();
        }
      })();
    } else {
      setCallStatus("Menunggu panggilan dari pembuat room...");
      startPolling();
    }

    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
      peer.close();
      remoteStreamRef.current = null;
      setRemoteReady(false);
    };
  }, [
    room.isHost,
    room.members.length,
    room.signalStoreUrl,
    room.signalUrl,
    room.status,
    outgoingStream,
  ]);

  const activateCamera = async () => {
    setStarting(true);
    setCallError(null);
    try {
      if (!window.isSecureContext) {
        throw new Error(
          "Kamera perlu HTTPS atau localhost. Buka aplikasi melalui localhost atau alamat HTTPS."
        );
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error(
          "Browser tidak mendukung kamera. Gunakan Chrome, Edge, atau Firefox versi terbaru."
        );
      }
      onStreamChange(
        await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: { facingMode: "user" },
        })
      );
    } catch (reason) {
      setCallError(cameraAccessError(reason));
    } finally {
      setStarting(false);
    }
  };

  const toggleTrack = (kind: "audio" | "video") => {
    const tracks =
      kind === "audio"
        ? outgoingStream?.getAudioTracks()
        : outgoingStream?.getVideoTracks();
    if (!tracks?.length) return;
    const enabled = !tracks[0].enabled;
    tracks.forEach((track) => {
      track.enabled = enabled;
    });
    if (kind === "audio") setAudioEnabled(enabled);
    else setVideoEnabled(enabled);
  };

  const capturePhoto = async () => {
    if (!localVideoRef.current || !remoteVideoRef.current) return;
    setCapturing(true);
    setCallError(null);
    try {
      const blob = await makePhoto(
        localVideoRef.current,
        remoteVideoRef.current,
        selectedFrame,
        filterId,
        effectId
      );
      const file = new File([blob], `ldr-${room.code.toLowerCase()}.jpg`, {
        type: "image/jpeg",
      });
      router.post(room.uploadUrl, { photo: file }, {
        forceFormData: true,
        preserveScroll: true,
        onStart: () => setUploading(true),
        onFinish: () => setUploading(false),
        onSuccess: () => setCallError(null),
        onError: (errors) =>
          setCallError(errors.photo ?? "Foto berdua gagal disimpan."),
      });
    } catch (reason) {
      setCallError(
        reason instanceof Error ? reason.message : "Foto berdua gagal dibuat."
      );
    } finally {
      setCapturing(false);
    }
  };

  const localFilter = getCssFilter(filterId, 80);
  const hostVideo = room.isHost ? (
    <video
      ref={localVideoRef}
      autoPlay
      muted
      playsInline
      style={{ filter: localFilter, transform: "scaleX(-1)" }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  ) : (
    <video
      ref={remoteVideoRef}
      autoPlay
      playsInline
      style={{ filter: localFilter }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
  const partnerVideo = room.isHost ? (
    <video
      ref={remoteVideoRef}
      autoPlay
      playsInline
      style={{ filter: localFilter }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  ) : (
    <video
      ref={localVideoRef}
      autoPlay
      muted
      playsInline
      style={{ filter: localFilter, transform: "scaleX(-1)" }}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );

  return (
    <section className="bg-[#202127] px-4 py-5 text-white sm:px-6 sm:py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Panggilan video</h2>
          <p
            role="status"
            className="mt-1 flex items-center gap-2 text-xs text-white/55"
          >
            <span
              className={`h-2 w-2 rounded-full ${remoteReady ? "bg-emerald-400" : "bg-amber-400"}`}
            />
            {callStatus}
          </p>
        </div>
        <span className="rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/60">
          Maksimal 2 peserta
        </span>
      </div>

      {callError && (
        <p
          role="alert"
          className="mt-4 rounded-xl border border-red-300/20 bg-red-950/60 px-4 py-3 text-sm text-red-100"
        >
          {callError}
        </p>
      )}
      {backgroundRemovalError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-amber-300/20 bg-amber-950/50 px-4 py-3 text-sm text-amber-100"
        >
          {backgroundRemovalError}
        </p>
      )}

      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <div
          role="group"
          aria-label="Video pembuat room"
          className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#2b2d34]"
        >
          <div className="relative aspect-video">
            {hostVideo}
            {(!outgoingStream || !videoEnabled) && (
              <div className="absolute inset-0 grid place-items-center bg-[#292a31] px-5 text-center">
                <div>
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white/65">
                    <VideoOff size={24} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-white/85">
                    {outgoingStream ? "Kamera dimatikan" : "Kamera belum diaktifkan"}
                  </p>
                  {!outgoingStream && (
                    <p className="mt-1 text-xs text-white/45">
                      Aktifkan kamera untuk mulai
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-8 text-sm font-semibold text-white">
            <span className="truncate">
              {room.isHost ? localMember?.nickname : remoteMember?.nickname} · host
            </span>
            <span className="shrink-0 rounded-md bg-black/35 px-2 py-1 text-[10px] font-medium text-white/75">
              {room.isHost ? "Kamu" : "Host"}
            </span>
          </div>
        </div>
        <div
          role="group"
          aria-label="Video pasangan"
          className="relative min-w-0 overflow-hidden rounded-xl border border-white/10 bg-[#2b2d34]"
        >
          <div className="relative aspect-video">
            {partnerVideo}
            {!remoteReady && (
              <div className="absolute inset-0 grid place-items-center bg-[#292a31] px-5 text-center">
                <div>
                  <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-white/10 text-white/65">
                    <UsersRound size={24} />
                  </span>
                  <p className="mt-3 text-sm font-semibold text-white/85">
                    {room.members.length < 2
                      ? "Menunggu pasangan bergabung"
                      : "Menghubungkan kamera pasangan"}
                  </p>
                  <p className="mt-1 text-xs text-white/45">
                    Video pasangan akan muncul di sini
                  </p>
                </div>
              </div>
            )}
          </div>
          <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-3 bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-8 text-sm font-semibold text-white">
            <span className="truncate">
              {room.isHost ? remoteMember?.nickname : localMember?.nickname} · pasangan
            </span>
            <span className="shrink-0 rounded-md bg-black/35 px-2 py-1 text-[10px] font-medium text-white/75">
              Pasangan
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {stream ? (
          <>
            <button
              type="button"
              onClick={() => toggleTrack("audio")}
              aria-label={audioEnabled ? "Matikan mikrofon" : "Nyalakan mikrofon"}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${audioEnabled ? "border-white/10 bg-[#34363e] text-white hover:bg-[#41434b]" : "border-red-300/20 bg-[#8f3038] text-white hover:bg-[#a43b45]"}`}
            >
              {audioEnabled ? <Mic size={17} /> : <MicOff size={17} />}
              {audioEnabled ? "Mikrofon" : "Nyalakan mic"}
            </button>
            <button
              type="button"
              onClick={() => toggleTrack("video")}
              aria-label={videoEnabled ? "Matikan kamera" : "Nyalakan kamera"}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${videoEnabled ? "border-white/10 bg-[#34363e] text-white hover:bg-[#41434b]" : "border-red-300/20 bg-[#8f3038] text-white hover:bg-[#a43b45]"}`}
            >
              {videoEnabled ? <Video size={17} /> : <VideoOff size={17} />}
              {videoEnabled ? "Kamera" : "Nyalakan kamera"}
            </button>
            <button
              type="button"
              onClick={() =>
                setBackgroundRemovalEnabled(!backgroundRemovalEnabled)
              }
              disabled={backgroundRemovalLoading}
              aria-pressed={backgroundRemovalEnabled}
              className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${backgroundRemovalEnabled ? "border-[#f0606a] bg-[#5b3038] text-[#ffd9dc] hover:bg-[#70404a]" : "border-white/10 bg-[#34363e] text-white hover:bg-[#41434b]"} disabled:cursor-wait disabled:opacity-60`}
            >
              <Sparkles size={17} />
              {backgroundRemovalLoading
                ? "Memuat penghapus latar..."
                : backgroundRemovalEnabled
                  ? "Latar dihapus"
                  : "Hapus latar"}
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => void activateCamera()}
            disabled={starting}
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#f0606a] bg-[#E53946] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c92f3b] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Video size={17} />
            {starting ? "Meminta izin..." : "Aktifkan kamera & mikrofon"}
          </button>
        )}
        <button
          type="button"
          onClick={() => void capturePhoto()}
          disabled={!remoteReady || !outgoingStream || capturing || uploading}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#f0606a] bg-[#E53946] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#c92f3b] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Camera size={17} />
          {capturing || uploading ? "Menyimpan..." : "Ambil foto berdua"}
        </button>
      </div>

      <div className="mt-5 rounded-xl border border-white/10 bg-[#25262d] p-4 sm:p-5">
        <div className="flex flex-col justify-between gap-5 lg:flex-row">
          <div className="min-w-0 flex-1">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-white/75">
              <Sparkles size={15} className="text-[#ff9ca4]" />
              Pilih bingkai untuk foto berdua
            </div>
            <div className="flex gap-2 overflow-x-auto pb-2">
              {frames.map((frame) => {
                const isSelected = selectedFrame.id === frame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setSelectedFrame(frame)}
                    aria-pressed={isSelected}
                    className={`group w-[104px] shrink-0 overflow-hidden rounded-lg border text-left transition ${isSelected ? "border-[#ff858d] bg-[#4b3036] ring-2 ring-[#e53946]/30" : "border-white/10 bg-[#303138] hover:border-white/30"}`}
                  >
                    <span
                      className="flex h-[104px] items-center justify-center overflow-hidden p-2"
                      style={{ backgroundColor: frame.background }}
                    >
                      {frame.image ? (
                        <img
                          src={frame.image}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <span className="flex h-full w-full flex-col gap-1 p-1">
                          <span className="grid min-h-0 flex-1 grid-cols-2 gap-1">
                            <span
                              className="grid place-items-center rounded-sm"
                              style={{ backgroundColor: frame.accent }}
                            >
                              <Camera size={13} color={frame.textColor} />
                            </span>
                            <span
                              className="grid place-items-center rounded-sm"
                              style={{ backgroundColor: frame.accent }}
                            >
                              <Camera size={13} color={frame.textColor} />
                            </span>
                          </span>
                          <span
                            className="h-1.5 w-full rounded-sm"
                            style={{ backgroundColor: frame.accent }}
                          />
                        </span>
                      )}
                    </span>
                    <span className="block truncate px-2 py-2 text-[11px] font-semibold text-white/85">
                      {frame.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="text-xs font-semibold text-white/65">
                Filter
                <select
                  value={filterId}
                  onChange={(event) =>
                    setFilterId(event.target.value as PhotoFilterId)
                  }
                  className="mt-1.5 h-11 w-full rounded-lg border border-white/10 !bg-[#34363e] px-3 text-sm !text-white"
                >
                  {photoFilters.map((filter) => (
                    <option key={filter.id} value={filter.id}>
                      {filter.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-xs font-semibold text-white/65">
                Efek
                <select
                  value={effectId}
                  onChange={(event) =>
                    setEffectId(event.target.value as PhotoEffectId)
                  }
                  className="mt-1.5 h-11 w-full rounded-lg border border-white/10 !bg-[#34363e] px-3 text-sm !text-white"
                >
                  {photoEffects.map((effect) => (
                    <option key={effect.id} value={effect.id}>
                      {effect.emoji} {effect.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          <div className="w-full shrink-0 lg:max-w-[300px]">
            <p className="mb-2 text-xs font-semibold text-white/65">
              Preview foto kalian
            </p>
            <div className="overflow-hidden rounded-lg border border-white/10 bg-[#303138]">
              <canvas
                ref={photoPreviewRef}
                aria-label={`Preview foto berdua dengan bingkai ${selectedFrame.name}`}
                className="block h-auto w-full"
              />
            </div>
            <p className="mt-2 text-[11px] leading-4 text-white/40">
              Preview langsung dari kamera kalian. Bingkai dan efek ikut tersimpan
              saat foto diambil.
            </p>
          </div>
        </div>

        {backgroundRemovalEnabled && (
          <p className="mt-4 text-xs text-white/45">
            Latar diganti dengan warna lembut dan diproses langsung di perangkat.
            Pemuatan model pertama kali memerlukan koneksi internet.
          </p>
        )}
      </div>
    </section>
  );
}
