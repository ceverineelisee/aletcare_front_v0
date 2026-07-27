"use client"

import { ArrowLeft, ShieldCheck } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { mediaUrl, type Resource } from "@/lib/api"

interface ResourceDetailScreenProps {
  resource: Resource
  onBack: () => void
}

function getEmbedUrl(url: string) {
  try {
    const parsed = new URL(url)
    if (parsed.hostname.includes("youtube.com")) {
      const videoId = parsed.searchParams.get("v")
      return videoId ? `https://www.youtube.com/embed/${videoId}` : url
    }
    if (parsed.hostname === "youtu.be") {
      return `https://www.youtube.com/embed${parsed.pathname}`
    }
    if (parsed.hostname.includes("vimeo.com")) {
      const id = parsed.pathname.replace("/", "")
      return `https://player.vimeo.com/video/${id}`
    }
    return url
  } catch {
    return url
  }
}

export function ResourceDetailScreen({ resource, onBack }: ResourceDetailScreenProps) {
  const authorInitials = (resource.author.name || "?")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase()

  return (
    <div className="flex flex-col h-full">
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground line-clamp-1">{resource.title}</h1>
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28 space-y-5">
        {resource.resource_type === "video" ? (
          resource.video_url ? (
            <div className="rounded-2xl overflow-hidden aspect-video bg-muted">
              <iframe
                src={getEmbedUrl(resource.video_url)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : resource.video_file ? (
            <video src={mediaUrl(resource.video_file) ?? undefined} controls className="w-full rounded-2xl bg-black" />
          ) : null
        ) : (
          resource.cover_image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={mediaUrl(resource.cover_image) ?? undefined}
              alt={resource.title}
              className="w-full rounded-2xl object-cover max-h-64"
            />
          )
        )}

        <div className="flex items-center gap-3">
          <Avatar className="w-11 h-11">
            <AvatarImage src={mediaUrl(resource.author.avatar) ?? undefined} />
            <AvatarFallback className="bg-primary/20 text-primary font-semibold">{authorInitials}</AvatarFallback>
          </Avatar>
          <div>
            <div className="flex items-center gap-1.5">
              <p className="font-medium text-foreground">{resource.author.name}</p>
              {resource.author.is_approved && <ShieldCheck className="w-4 h-4 text-primary" />}
            </div>
            {resource.author.specialty && (
              <p className="text-xs text-muted-foreground">{resource.author.specialty}</p>
            )}
          </div>
        </div>

        <h2 className="text-lg font-semibold text-foreground text-balance">{resource.title}</h2>

        {resource.content && (
          <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{resource.content}</p>
        )}
      </div>
    </div>
  )
}
