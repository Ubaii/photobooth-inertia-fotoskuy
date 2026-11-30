import { useEffect, useState } from "react";
import { router, useForm } from "@inertiajs/react";
import type { FormEvent } from "react";
import {
  ArrowRight,
  Camera,
  Check,
  Clock3,
  Copy,
  Heart,
  HeartHandshake,
  KeyRound,
  LockKeyhole,
  MessageCircleHeart,
  Radio,
  Sparkles,
  Upload,
  UsersRound,
  Video,
} from "lucide-react";
import { Link } from "@/lib/navigation";
import LocalizedContent from "../features/preferences/LocalizedContent";
import LdrVideoCall, {
  LdrCameraPreview,
} from "../features/ldr/LdrVideoCall";

type LdrPhoto = {
  id: number;
  url: string;
  nickname: string;
  createdAt: string | null;
};

type LdrMember = {
  id: number;
  nickname: string;
  isHost: boolean;
};

type LdrRoomData = {
  id: number;
  code: string;
  status: "open" | "closed" | "expired";
  isHost: boolean;
  expiresAt: string;
  url: string;
  stateUrl: string;
  uploadUrl: string;
  signalUrl: string;
  signalStoreUrl: string;
  leaveUrl: string;
  members: LdrMember[];
  photos: LdrPhoto[];
};

type LdrRoomProps = {
  room: LdrRoomData | null;
  activeRooms: LdrRoomData[];
};

const flowSteps = [
  {
    number: "01",
    title: "Buat room",
    description: "Buat ruang privat dan dapatkan kode undangan.",
    icon: KeyRound,
  },
  {
    number: "02",
    title: "Kirim kode",
    description: "Pasangan login lalu bergabung dengan kode room.",
    icon: MessageCircleHeart,
  },
  {
    number: "03",
    title: "Panggilan dan foto berdua",
    description:
      "Nyalakan kamera, pilih filter dan bingkai gratis, lalu simpan foto bersama.",
    icon: Camera,
  },
];

function LdrRoom({ room: initialRoom, activeRooms }: LdrRoomProps) {
  const [room, setRoom] = useState(initialRoom);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const createForm = useForm({ nickname: "" });
  const joinForm = useForm({ nickname: "", code: "" });
  const photoForm = useForm<{ photo: File | null }>({ photo: null });
  const [leaving, setLeaving] = useState(false);
  const [preparedStream, setPreparedStream] = useState<MediaStream | null>(null);

  const updatePreparedStream = (nextStream: MediaStream | null) => {
    if (preparedStream && preparedStream !== nextStream) {
      preparedStream.getTracks().forEach((track) => track.stop());
    }
    setPreparedStream(nextStream);
  };

  useEffect(() => {
    setRoom(initialRoom);
  }, [initialRoom]);

  useEffect(
    () => () => preparedStream?.getTracks().forEach((track) => track.stop()),
    [preparedStream]
  );

  useEffect(() => {
    if (!room || room.status !== "open") return;

    let active = true;
    let timer: number | undefined;
    let requestInFlight = false;

    const syncRoom = async () => {
      if (requestInFlight) return;
      requestInFlight = true;

      try {
        const response = await fetch(room.stateUrl, {
          credentials: "same-origin",
          headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
        });
        if (!response.ok) {
          throw new Error("Room gagal diperbarui.");
        }

        const result: { room: LdrRoomData } = await response.json();
        if (!active) return;
        setRoom(result.room);
        setSyncError(null);
        if (result.room.status !== "open" && timer !== undefined) {
          window.clearInterval(timer);
        }
      } catch {
        if (active) {
          setSyncError("Koneksi room terputus. Memeriksa ulang otomatis...");
        }
      } finally {
        requestInFlight = false;
      }
    };

    timer = window.setInterval(() => void syncRoom(), 3000);
    return () => {
      active = false;
      if (timer !== undefined) window.clearInterval(timer);
    };
  }, [room?.code, room?.stateUrl, room?.status]);

  const submitCreate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    createForm.post("/ldr/rooms", { preserveScroll: true });
  };

  const submitJoin = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    joinForm.post("/ldr/rooms/join", { preserveScroll: true });
  };

  const submitPhoto = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!room) return;
    photoForm.post(room.uploadUrl, {
      forceFormData: true,
      preserveScroll: true,
      onSuccess: () => photoForm.reset(),
    });
  };

  const copyRoomCode = async () => {
    if (!room) return;
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      setSyncError(null);
    } catch {
      setSyncError("Kode tidak bisa disalin otomatis. Silakan salin secara manual.");
    }
  };

  const leaveRoom = () => {
    if (!room) return;
    router.post(room.leaveUrl, {}, {
      preserveScroll: true,
      onStart: () => setLeaving(true),
      onFinish: () => setLeaving(false),
      onSuccess: () => updatePreparedStream(null),
      onError: (errors) =>
        setSyncError(errors.room ?? "Room tidak dapat ditutup. Coba lagi."),
    });
  };

  return (
    <LocalizedContent>
      <main
        className={
          room
            ? "ldr-room-page min-h-screen overflow-hidden bg-[#f3f4f6] px-4 pb-10 pt-24 text-[#171717] sm:px-6 lg:px-8"
            : "ldr-room-page min-h-screen overflow-hidden px-5 pb-32 pt-32 text-[#171717] sm:px-8 lg:px-12"
        }
      >
        <div className={`mx-auto ${room ? "max-w-[1440px]" : "max-w-6xl"}`}>
          {!room && (
            <>
          <div
            role="status"
            className="mx-auto mb-8 flex w-fit max-w-full items-center gap-2 rounded-full border-2 border-[#171717] bg-white/90 px-4 py-2 text-center text-[11px] font-bold text-[#5b4b42] shadow-[3px_3px_0_#171717] sm:text-xs"
          >
            <Radio size={15} className="shrink-0 text-[#E53946]" />
            <span>Room privat · maksimal 2 orang</span>
          </div>

          <header className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
            <div>
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#171717]/15 bg-white/80 px-4 py-2 text-[10px] font-black tracking-[0.2em] text-[#9D3039]">
                <HeartHandshake size={15} />
                FOTOSKUY <span className="text-[#E53946]">/</span> LDR ROOM
              </div>

              <h1 className="max-w-2xl text-4xl font-black leading-[1.04] tracking-tight sm:text-5xl lg:text-6xl">
                Beda tempat,
                <span className="block text-[#E53946]">satu frame.</span>
              </h1>
              <p className="mt-5 max-w-xl text-sm leading-6 text-[#242424]/65 sm:text-base sm:leading-7">
                Buat room privat, kirim kode ke pasangan, lalu lakukan
                panggilan audio/video. Gunakan bingkai, filter, dan efek gratis
                sebelum menyimpan foto berdua ke room.
              </p>

              {!room && (
                <a
                  href="#ldr-room-options"
                  className="mt-5 inline-flex min-h-12 items-center justify-center gap-2 rounded-full border-2 border-[#171717] bg-[#E53946] px-5 py-3 text-sm font-black text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B]"
                >
                  <HeartHandshake size={18} />
                  Buat room LDR
                  <ArrowRight size={17} />
                </a>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#171717]/10 bg-white/80 px-4 py-2 text-xs font-semibold text-[#242424]/65">
                  <LockKeyhole size={14} />
                  Hanya akun yang diundang
                </span>
                <span className="inline-flex items-center gap-2 rounded-full border border-[#171717]/10 bg-white/80 px-4 py-2 text-xs font-semibold text-[#242424]/65">
                  <Clock3 size={14} />
                  Room aktif 24 jam
                </span>
              </div>
            </div>

            <div
              aria-label="Ilustrasi sesi foto jarak jauh"
              className="relative mx-auto flex min-h-[260px] w-full max-w-[500px] items-center justify-center sm:min-h-[320px]"
            >
              <div className="absolute left-[8%] top-[15%] h-44 w-44 rounded-full bg-[#F8DDE0] blur-2xl sm:h-56 sm:w-56" />
              <div className="absolute bottom-[10%] right-[8%] h-40 w-40 rounded-full bg-[#E8D9CA] blur-2xl sm:h-52 sm:w-52" />
              <div className="relative flex w-full items-center justify-center">
                <div className="w-[38%] -rotate-6 rounded-[22px] border-2 border-[#171717] bg-white p-2.5 shadow-[5px_5px_0_#171717] sm:p-3">
                  <div className="grid aspect-[4/5] place-items-center rounded-[15px] bg-[#F5E9DE]">
                    <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-[#171717] bg-[#E8D9CA] text-[#7F5E4A]">
                      <UsersRound size={29} />
                    </div>
                  </div>
                  <div className="px-1 pb-1 pt-3">
                    <div className="h-2 w-3/4 rounded-full bg-[#242424]/15" />
                    <div className="mt-2 h-2 w-1/2 rounded-full bg-[#242424]/10" />
                  </div>
                </div>
                <div className="z-10 -mx-4 grid h-14 w-14 shrink-0 place-items-center rounded-full border-2 border-[#171717] bg-[#E53946] text-white shadow-[4px_4px_0_#171717] sm:-mx-5 sm:h-[4.25rem] sm:w-[4.25rem]">
                  <Heart size={25} fill="currentColor" />
                </div>
                <div className="w-[38%] rotate-6 rounded-[22px] border-2 border-[#171717] bg-white p-2.5 shadow-[5px_5px_0_#171717] sm:p-3">
                  <div className="grid aspect-[4/5] place-items-center rounded-[15px] bg-[#F8DDE0]">
                    <div className="grid h-16 w-16 place-items-center rounded-full border-2 border-[#171717] bg-[#E53946] text-white">
                      <HeartHandshake size={29} />
                    </div>
                  </div>
                  <div className="px-1 pb-1 pt-3">
                    <div className="h-2 w-3/4 rounded-full bg-[#242424]/15" />
                    <div className="mt-2 h-2 w-1/2 rounded-full bg-[#242424]/10" />
                  </div>
                </div>
                <span className="absolute right-[5%] top-[8%] grid h-10 w-10 place-items-center rounded-xl border-2 border-[#171717] bg-[#fffdf9] text-[#E53946] shadow-[3px_3px_0_#171717] sm:right-[10%]">
                  <Video size={19} />
                </span>
                <span className="absolute bottom-[5%] left-[5%] grid h-10 w-10 place-items-center rounded-xl border-2 border-[#171717] bg-[#fffdf9] text-[#9D7B5F] shadow-[3px_3px_0_#171717] sm:left-[10%]">
                  <Sparkles size={19} />
                </span>
              </div>
            </div>
          </header>
            </>
          )}

          {room ? (
            <section
              aria-labelledby="ldr-room-heading"
              className="ldr-meeting-shell overflow-hidden rounded-[24px] border border-[#36383e] bg-[#202127] text-white shadow-[0_24px_70px_rgba(16,18,24,0.2)]"
            >
              <header className="flex flex-col gap-4 border-b border-white/10 bg-[#25262d] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E53946] text-white">
                    <HeartHandshake size={20} />
                  </span>
                  <div className="min-w-0">
                    <h1 id="ldr-room-heading" className="truncate text-base font-bold sm:text-lg">
                      Fotoskuy · Room berdua
                    </h1>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-white/55">
                      <span className="inline-flex items-center gap-1.5">
                        <span className={`h-2 w-2 rounded-full ${room.status === "open" ? "bg-emerald-400" : "bg-white/35"}`} />
                        {room.status === "open" ? "Room aktif" : "Room berakhir"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Kode {room.code}</span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void copyRoomCode()}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                    {copied ? "Tersalin" : "Salin kode"}
                  </button>
                  <button
                    type="button"
                    onClick={leaveRoom}
                    disabled={leaving}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#E9545E] bg-[#E53946] px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-[#ca303b] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {leaving ? "Keluar..." : room.isHost ? "Akhiri room" : "Keluar"}
                  </button>
                </div>
              </header>

              <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-5 py-3 sm:px-7">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-white/40">
                  Peserta
                </span>
                {room.members.map((member) => (
                  <span
                    key={member.id}
                    className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/85"
                  >
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#41434b] text-[10px] font-bold text-white">
                      {member.nickname.slice(0, 1).toUpperCase()}
                    </span>
                    {member.nickname}
                    {member.isHost && <span className="text-[10px] text-white/40">Host</span>}
                  </span>
                ))}
                {room.members.length < 2 && room.status === "open" && (
                  <span className="inline-flex items-center gap-2 rounded-full border border-dashed border-white/20 px-3 py-1.5 text-xs text-white/50">
                    <UsersRound size={13} />
                    Menunggu pasangan
                  </span>
                )}
              </div>

              {syncError && (
                <p
                  role="alert"
                  className="mx-5 mt-4 rounded-xl border border-[#f18b91]/30 bg-[#6c2b32] px-4 py-3 text-sm text-white sm:mx-7"
                >
                  {syncError}
                </p>
              )}
              {room.status === "open" ? (
                <>
                  <LdrVideoCall
                    room={room}
                    stream={preparedStream}
                    onStreamChange={updatePreparedStream}
                  />
                  <form
                    onSubmit={submitPhoto}
                    className="mx-4 mb-5 flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#292a31] p-4 sm:mx-6 sm:flex-row sm:items-end sm:p-5"
                  >
                    <label className="min-w-0 flex-1 text-xs font-semibold text-white/80">
                      Bagikan foto dari perangkat
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="user"
                        onChange={(event) =>
                          photoForm.setData(
                            "photo",
                            event.target.files?.[0] ?? null
                          )
                        }
                        className="mt-2 block w-full rounded-xl border border-white/15 !bg-[#202127] px-3 py-2.5 text-sm font-medium !text-white file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-2 file:font-bold file:text-white"
                      />
                    </label>
                    <button
                      type="submit"
                      disabled={!photoForm.data.photo || photoForm.processing}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#E9545E] bg-[#E53946] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#ca303b] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Upload size={16} />
                      {photoForm.processing ? "Mengirim..." : "Bagikan foto"}
                    </button>
                  </form>
                  {photoForm.errors.photo && (
                    <p role="alert" className="mx-5 mb-4 text-sm text-[#ff9ca4] sm:mx-7">
                      {photoForm.errors.photo}
                    </p>
                  )}
                </>
              ) : (
                <div className="m-5 rounded-2xl border border-white/10 bg-[#292a31] px-5 py-12 text-center sm:m-7">
                  <Video size={28} className="mx-auto text-white/35" />
                  <p className="mt-3 font-semibold text-white/80">Room ini sudah berakhir</p>
                  <p className="mt-1 text-sm text-white/45">Buat room baru untuk melanjutkan.</p>
                </div>
              )}

            </section>
          ) : (
            <section
              id="ldr-room-options"
              aria-label="Pilihan LDR Room"
              className="mt-10 scroll-mt-24 grid gap-5 lg:grid-cols-2"
            >
              <article className="relative overflow-hidden !rounded-[28px] !border-[#171717]/10 bg-[#fff8f6] p-6 text-[#171717] !shadow-[0_16px_40px_rgba(23,23,23,0.08)] sm:p-8">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-[#E53946]/15 blur-2xl"
                />
                <div className="relative">
                  <div className="flex items-start justify-between gap-4">
                    <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#E53946]/15 bg-white text-[#E53946]">
                      <HeartHandshake size={24} />
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E53946]/20 bg-white/80 px-3 py-1.5 text-[10px] font-black tracking-[0.12em] text-[#9D3039]">
                      <UsersRound size={13} />
                      PEMBUAT ROOM
                    </span>
                  </div>
                  <p className="mt-6 text-[10px] font-black tracking-[0.2em] text-[#9D3039]">
                    MULAI DARI SINI
                  </p>
                  <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                    Buat room berdua
                  </h2>
                  <p className="mt-3 max-w-md text-sm leading-6 text-[#242424]/65">
                    Room privat untuk dua akun, aktif selama 24 jam. Kode
                    undangan langsung muncul setelah room dibuat.
                  </p>
                  <form onSubmit={submitCreate} className="mt-6">
                    <label
                      htmlFor="ldr-create-nickname"
                      className="block text-xs font-bold text-[#242424]/80"
                    >
                      Nama panggilan di room (opsional)
                      <input
                        id="ldr-create-nickname"
                        name="nickname"
                        type="text"
                        value={createForm.data.nickname}
                        onChange={(event) =>
                          createForm.setData("nickname", event.target.value)
                        }
                        maxLength={24}
                        autoComplete="nickname"
                        placeholder="Contoh: Beth"
                        className="mt-2 h-12 w-full rounded-xl border-2 border-[#171717]/15 !bg-white px-4 text-sm font-medium !text-[#171717] outline-none placeholder:text-[#171717]/50 focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10"
                      />
                    </label>
                    {createForm.errors.nickname && (
                      <p role="alert" className="mt-2 text-xs text-[#8F242D]">
                        {createForm.errors.nickname}
                      </p>
                    )}
                    <button
                      type="submit"
                      disabled={createForm.processing}
                      className="mt-5 inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-[#171717] bg-[#E53946] px-6 py-4 text-base font-black text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:min-w-56"
                    >
                      {createForm.processing ? "Sedang membuat room..." : "Buat room sekarang"}
                      <ArrowRight size={17} />
                    </button>
                  </form>
                </div>
              </article>

              <article className="!rounded-[28px] !border-[#171717]/10 bg-white/95 p-6 !shadow-[0_16px_40px_rgba(23,23,23,0.08)] sm:p-8">
                <div className="flex items-start justify-between gap-4">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl border-2 border-[#171717] bg-[#F8DDE0] text-[#9D3039]">
                    <KeyRound size={23} />
                  </span>
                  <span className="rounded-full bg-[#F4F0EC] px-3 py-1.5 text-[10px] font-black tracking-[0.12em] text-[#7F5E4A]">
                    UNDANGAN
                  </span>
                </div>
                <p className="mt-6 text-[10px] font-black tracking-[0.2em] text-[#9D3039]">
                  SUDAH PUNYA KODE?
                </p>
                <h2 className="mt-2 text-2xl font-black sm:text-3xl">
                  Gabung ke room
                </h2>
                <p className="mt-3 text-sm leading-6 text-[#242424]/60">
                  Masukkan kode yang dibagikan pembuat room. Kedua orang harus
                  masuk dengan akun Fotoskuy.
                </p>
                <form onSubmit={submitJoin} className="mt-6 space-y-4">
                  <label className="block text-xs font-bold text-[#242424]/75">
                    Nama panggilan di room (opsional)
                    <input
                      value={joinForm.data.nickname}
                      onChange={(event) =>
                        joinForm.setData("nickname", event.target.value)
                      }
                      autoComplete="nickname"
                      maxLength={24}
                      placeholder="Contoh: Beth"
                      className="mt-2 h-12 w-full rounded-xl border-2 border-[#171717]/15 !bg-white px-4 text-sm font-medium !text-[#171717] outline-none transition placeholder:text-[#171717]/45 focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10"
                    />
                  </label>
                  <label className="block text-xs font-bold text-[#242424]/75">
                    Kode room
                    <input
                      value={joinForm.data.code}
                      onChange={(event) =>
                        joinForm.setData(
                          "code",
                          event.target.value.toUpperCase()
                        )
                      }
                      autoComplete="off"
                      placeholder="FSK-AB12XYZ"
                      maxLength={11}
                      required
                      className="mt-2 h-12 w-full rounded-xl border-2 border-[#171717]/15 !bg-white px-4 text-sm font-bold !text-[#171717] uppercase tracking-[0.14em] outline-none transition placeholder:text-[#171717]/45 focus:border-[#E53946] focus:ring-4 focus:ring-[#E53946]/10"
                    />
                    {joinForm.errors.code && (
                      <span role="alert" className="mt-2 block text-xs text-[#8F242D]">
                        {joinForm.errors.code}
                      </span>
                    )}
                  </label>
                  <button
                    type="submit"
                    disabled={joinForm.processing}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#171717] bg-[#E53946] px-5 py-3.5 text-sm font-bold text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5 hover:bg-[#C92F3B] disabled:opacity-50"
                  >
                    {joinForm.processing ? "Memeriksa kode..." : "Gabung ke room"}
                    <ArrowRight size={17} />
                  </button>
                </form>
              </article>
            </section>
          )}

          {room && (
            <section
              aria-labelledby="ldr-gallery-heading"
              className="mt-5 rounded-2xl border border-[#dedfe3] bg-white p-5 text-[#171717] shadow-[0_8px_24px_rgba(16,18,24,0.06)] sm:p-6"
            >
              <div className="flex items-end justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold tracking-[0.18em] text-[#9D3039]">
                    MOMEN KALIAN
                  </p>
                  <h2 id="ldr-gallery-heading" className="mt-1 text-xl font-bold">
                    Foto di room
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#242424]/50">
                  {room.photos.length} / 30
                </span>
              </div>
                {room.photos.length > 0 ? (
                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {room.photos.map((photo) => (
                      <div
                        key={photo.id}
                        className="overflow-hidden rounded-xl border border-[#e5e5e8] bg-white"
                      >
                        <img
                          src={photo.url}
                          alt={`Foto dari ${photo.nickname}`}
                          loading="lazy"
                          className="aspect-square w-full object-cover"
                        />
                        <div className="truncate px-3 py-2 text-xs font-semibold">
                          {photo.nickname}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl bg-[#f5f5f6] px-4 py-6 text-center text-sm text-[#242424]/55">
                    Belum ada foto yang dibagikan di room ini.
                  </p>
                )}
            </section>
          )}

          {!room && (
            <LdrCameraPreview
              stream={preparedStream}
              onStreamChange={updatePreparedStream}
            />
          )}

          {!room && activeRooms.length > 0 && (
            <section
              aria-labelledby="ldr-active-rooms"
              className="mt-8 rounded-[28px] border-2 border-[#171717] bg-[#F4ECE5] p-6 shadow-[5px_5px_0_#171717] sm:p-8"
            >
              <h2 id="ldr-active-rooms" className="text-xl font-black">
                Room aktifmu
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {activeRooms.map((activeRoom) => (
                  <Link
                    key={activeRoom.id}
                    to={activeRoom.url}
                    className="flex items-center justify-between gap-3 rounded-2xl border-2 border-[#171717] bg-white p-4 font-bold shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5"
                  >
                    <span>
                      <span className="block text-xs text-[#9D3039]">
                        KODE ROOM
                      </span>
                      <span className="mt-1 block">{activeRoom.code}</span>
                    </span>
                    <ArrowRight size={18} />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {!room && (
            <>
              <section
                aria-labelledby="ldr-flow-heading"
                className="mt-12 rounded-[28px] border-2 border-[#171717] bg-[#F4ECE5] p-6 shadow-[5px_5px_0_#171717] sm:p-8"
              >
                <div>
                  <p className="text-[10px] font-black tracking-[0.2em] text-[#9D3039]">
                    GAMPANG BANGET
                  </p>
                  <h2
                    id="ldr-flow-heading"
                    className="mt-2 text-2xl font-black sm:text-3xl"
                  >
                    Jaraknya jauh, alurnya dekat.
                  </h2>
                </div>
                <ol className="mt-7 grid gap-4 md:grid-cols-3">
                  {flowSteps.map(({ number, title, description, icon: Icon }) => (
                    <li
                      key={number}
                      className="relative rounded-2xl border-2 border-[#171717] bg-[#fffdf9] p-5 shadow-[3px_3px_0_#171717]"
                    >
                      <div className="flex items-center justify-between">
                        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#F8DDE0] text-[#9D3039]">
                          <Icon size={20} />
                        </span>
                        <span className="text-xs font-black tracking-[0.16em] text-[#E53946]">
                          {number}
                        </span>
                      </div>
                      <h3 className="mt-4 font-black">{title}</h3>
                      <p className="mt-1 text-xs leading-5 text-[#242424]/60">
                        {description}
                      </p>
                    </li>
                  ))}
                </ol>
              </section>

              <p className="mx-auto mt-6 max-w-3xl text-center text-xs leading-5 text-[#242424]/50">
                Semua bingkai dan room gratis. Room privat hanya untuk dua akun,
                foto tersimpan di penyimpanan privat server, dan room berakhir
                otomatis setelah 24 jam.
              </p>
            </>
          )}
        </div>
      </main>
    </LocalizedContent>
  );
}

export default LdrRoom;
