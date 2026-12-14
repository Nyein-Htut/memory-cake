import Link from "next/link";
import { notFound } from "next/navigation";
import { sql } from "@/lib/db";
import PublicHeader from "@/components/PublicHeader";
import PhotoGallery from "@/components/PhotoGallery";
import ChatWidget from "@/components/ChatWidget";   
import { getLang, getT } from "@/lib/i18n/server";
import { photoCountLabel } from "@/lib/i18n/dictionaries";
import { pickLang } from "@/lib/i18n/pick";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 24;

async function getFolder(id) {
  const rows = await sql`
    SELECT * FROM folders
    WHERE id = ${id}
  `;
  return rows[0] || null;
}

async function getFirstPagePhotos(id) {
  const photos = await sql`
    SELECT *
    FROM photos
    WHERE folder_id = ${id}
    ORDER BY position ASC, created_at ASC
    LIMIT ${PAGE_SIZE}
  `;

  const totalRows = await sql`
    SELECT COUNT(*)::int AS count
    FROM photos
    WHERE folder_id = ${id}
  `;

  return {
    photos,
    total: totalRows[0].count,
  };
}

export default async function FolderPage({ params }) {
  const lang = getLang();
  const t = getT(lang);
  const folderId = Number(params.id);

  if (Number.isNaN(folderId)) notFound();

  const folder = await getFolder(folderId);

  if (!folder) notFound();

  const { photos, total } = await getFirstPagePhotos(folderId);

  const displayName = pickLang(lang, folder.name, folder.name_en, folder.name_my);
  const displayDescription = pickLang(lang, folder.description, folder.description_en, folder.description_my);

  return (
    <div className="min-h-screen flex flex-col bg-[#F0E6DA]">
      <PublicHeader />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-12">
        <Link href="/" className="text-sm text-cocoa-500 hover:text-cocoa-800 transition-colors">
          {t("folder.back")}
        </Link>

        <div className="mt-5 mb-8 sm:mb-10">
          <h1 className="font-serif font-semibold text-3xl sm:text-4xl md:text-5xl text-cocoa-900">
            {displayName}
          </h1>

          {displayDescription && (
            <p className="mt-3 max-w-2xl text-sm sm:text-base text-cocoa-600">{displayDescription}</p>
          )}

          <p className="mt-3 text-xs uppercase tracking-wider text-cocoa-500">{photoCountLabel(t, total)}</p>
        </div>

        {total === 0 ? (
          <div className="py-20 text-center text-cocoa-500">
            <p className="font-serif text-xl">{t("folder.empty")}</p>
          </div>
        ) : (
          <PhotoGallery
            folderId={folderId}
            folderName={folder.name}
            folderNameEn={folder.name_en || ""}
            folderNameMy={folder.name_my || ""}
            orderable={folder.orderable !== false}
            orderFormType={folder.order_form_type || "cake"}
            dessertOptions={folder.dessert_options || []}
            dessertMinQuantity={folder.dessert_min_quantity || 6}
            initialPhotos={photos}
            total={total}
            pageSize={PAGE_SIZE}
          />
        )}
      </main>

      <footer className="border-t border-cocoa-300/60 bg-[#F0E6DA] py-6 text-center text-xs text-cocoa-500">
        {t("folder.footer")}
      </footer>
      <ChatWidget /> 
    </div>
  );
}
