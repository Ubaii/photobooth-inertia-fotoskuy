import { useState } from "react";
import { router } from "@inertiajs/react";
import { ArrowLeft, Camera, Images, Trash2 } from "lucide-react";
import { Link } from "@/lib/navigation";
import { routes } from "../config/routes";
import LocalizedContent from "../features/preferences/LocalizedContent";

type GalleryPhoto = {
  id: number;
  url: string;
  createdAt: string | null;
};

type GalleryProps = {
  photos: GalleryPhoto[];
};

function Gallery({ photos }: GalleryProps) {
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");

  const deletePhoto = (id: number) => {
    if (!window.confirm("Hapus foto ini dari galeri akunmu?")) return;

    setError("");
    setDeletingId(id);
    router.delete(`/gallery/${id}`, {
      preserveScroll: true,
      onError: (errors) => {
        setError(
          Object.values(errors).find((message) => message.trim().length > 0) ??
            "Foto gagal dihapus."
        );
      },
      onFinish: () => setDeletingId(null),
    });
  };

  return (
    <LocalizedContent>
      <main className="min-h-screen px-4 pb-28 pt-32 text-[#242424] sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Link
            to={routes.profile}
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#9D3039] hover:underline"
          >
            <ArrowLeft size={16} />
            Kembali ke akun
          </Link>

          <header className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-[#171717]/10 bg-white/80 px-3 py-1.5 text-[10px] font-black tracking-[0.18em] text-[#9D3039]">
                <Images size={14} />
                ALBUM PRIBADI
              </p>
              <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
                Galeri fotoku
              </h1>
              <p className="mt-2 text-sm text-[#242424]/60">
                Foto final yang kamu simpan, hanya bisa dibuka dari akunmu.
                Maksimal 100 foto.
              </p>
            </div>
            <Link
              to={routes.booth}
              className="inline-flex items-center gap-2 rounded-full border-2 border-[#171717] bg-[#E53946] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5"
            >
              <Camera size={16} />
              Foto lagi
            </Link>
          </header>

          {error && (
            <p
              role="alert"
              className="mt-5 rounded-2xl border border-[#E8A6AA] bg-[#FCEAEC] px-4 py-3 text-sm text-[#8F242D]"
            >
              {error}
            </p>
          )}

          {photos.length === 0 ? (
            <section className="mt-8 rounded-3xl border-2 border-dashed border-[#171717]/20 bg-white/75 px-6 py-16 text-center">
              <Images className="mx-auto text-[#9D3039]" size={38} />
              <h2 className="mt-4 text-xl font-black">Galeri masih kosong</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#242424]/60">
                Selesaikan sesi foto, lalu pilih “Simpan ke Galeri” pada hasil
                berbingkai untuk menyimpannya di akunmu.
              </p>
              <Link
                to={routes.booth}
                className="mt-6 inline-flex items-center gap-2 rounded-full border-2 border-[#171717] bg-[#F8DDE0] px-5 py-3 text-sm font-bold text-[#9D3039] shadow-[3px_3px_0_#171717] transition hover:-translate-y-0.5"
              >
                <Camera size={16} />
                Mulai foto
              </Link>
            </section>
          ) : (
            <section
              aria-label="Foto tersimpan"
              className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
            >
              {photos.map((photo) => (
                <article
                  key={photo.id}
                  className="overflow-hidden rounded-2xl border-2 border-[#171717] bg-white shadow-[3px_3px_0_#171717]"
                >
                  <a
                    href={photo.url}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Buka foto ukuran penuh"
                  >
                    <img
                      src={photo.url}
                      alt={`Foto galeri ${photo.id}`}
                      loading="lazy"
                      className="aspect-[3/4] w-full bg-[#F4ECE5] object-contain"
                    />
                  </a>
                  <div className="flex items-center justify-between gap-2 p-3">
                    <time
                      className="min-w-0 text-xs text-[#242424]/55"
                      dateTime={photo.createdAt ?? undefined}
                    >
                      {photo.createdAt
                        ? new Date(photo.createdAt).toLocaleDateString("id-ID")
                        : "Foto tersimpan"}
                    </time>
                    <button
                      type="button"
                      onClick={() => deletePhoto(photo.id)}
                      disabled={deletingId === photo.id}
                      aria-label="Hapus foto dari galeri"
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#171717]/15 text-[#9D3039] transition hover:bg-[#F8DDE0] disabled:opacity-50"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </article>
              ))}
            </section>
          )}
        </div>
      </main>
    </LocalizedContent>
  );
}

export default Gallery;
