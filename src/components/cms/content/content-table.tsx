"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { ExternalLink, Trash2 } from "lucide-react";
import { deleteTitleAction } from "@/app/(cms)/cms/content/actions";
import { DeleteConfirmDialog } from "@/components/cms/content/delete-confirm-dialog";
import { CmsStatus } from "@/components/cms/cms-page-header";
import { MediaImage } from "@/components/media-image";
import { displayCmsImage } from "@/lib/bunny-thumbnail";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatWhen } from "@/lib/cms/format";
import { cn } from "cn";

export type ContentRow = {
  id: string;
  name: string;
  slug: string;
  kind: "SERIES" | "SINGLE";
  status: string;
  poster: string;
  brandName: string;
  brandSlug: string;
  episodeCount: number;
  updatedAt: string;
  watchHref: string | null;
};

export function ContentTable({
  rows,
  canDelete,
}: {
  rows: ContentRow[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<ContentRow | null>(null);

  if (rows.length === 0) {
    return (
      <p className="text-slate text-sm">No titles match these filters yet.</p>
    );
  }

  return (
    <>
      <section className="border-hairline bg-linen overflow-hidden rounded-2xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[44%]">Title</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Station</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Episodes</TableHead>
              <TableHead>Updated</TableHead>
              <TableHead className="w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow
                key={row.id}
                className={cn(
                  "hover:bg-canvas/80 cursor-pointer",
                  pending && target?.id === row.id && "opacity-60",
                )}
                onClick={() => router.push(`/cms/content/${row.id}`)}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="bg-hero relative size-12 shrink-0 overflow-hidden rounded-lg">
                      {row.poster.startsWith("http") ||
                      row.poster.startsWith("/") ? (
                        <MediaImage
                          src={displayCmsImage(row.poster)}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="48px"
                        />
                      ) : (
                        <div className="bg-canvas size-full" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-ink truncate font-medium">
                        {row.name}
                      </p>
                      <p className="text-slate truncate text-xs">{row.slug}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  {row.kind === "SERIES" ? "Series" : "Movie"}
                </TableCell>
                <TableCell>{row.brandName}</TableCell>
                <TableCell>
                  <CmsStatus status={row.status} />
                </TableCell>
                <TableCell>
                  {row.kind === "SERIES" ? row.episodeCount : "—"}
                </TableCell>
                <TableCell className="text-slate">
                  {formatWhen(new Date(row.updatedAt))}
                </TableCell>
                <TableCell className="text-right">
                  <div
                    className="flex items-center justify-end gap-1"
                    onClick={(event) => event.stopPropagation()}
                  >
                    {row.watchHref ? (
                      <Link
                        href={row.watchHref}
                        target="_blank"
                        aria-label={`Open ${row.name}`}
                        className={buttonVariants({
                          variant: "ghost",
                          size: "icon-sm",
                        })}
                      >
                        <ExternalLink className="size-3.5" />
                      </Link>
                    ) : null}
                    {canDelete ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="text-destructive hover:text-destructive"
                        aria-label={`Delete ${row.name}`}
                        onClick={() => setTarget(row)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <DeleteConfirmDialog
        open={Boolean(target)}
        onOpenChange={(open) => {
          if (!open) setTarget(null);
        }}
        title={target ? `Delete “${target.name}”?` : "Delete title?"}
        description={
          target?.kind === "SERIES"
            ? "This removes the series, every episode, homepage placements, and the matching Bunny videos and posters."
            : "This removes the movie from the catalogue and deletes its Bunny video and poster."
        }
        confirmLabel="Delete title"
        onConfirm={() => {
          if (!target) return;
          const id = target.id;
          return new Promise<void>((resolve, reject) => {
            startTransition(async () => {
              try {
                const result = await deleteTitleAction(id);
                if (result?.error) throw new Error(result.error);
                setTarget(null);
                router.refresh();
                resolve();
              } catch (error) {
                reject(error);
              }
            });
          });
        }}
      />
    </>
  );
}
