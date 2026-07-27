"use client"

import { ArrowLeft, BookOpen, Video, Plus, Search, ShieldCheck, Loader2 } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useEffect, useState } from "react"
import { useAuth } from "@/lib/auth-context"
import { listResources, mediaUrl, type Resource } from "@/lib/api"
import { ResourceDetailScreen } from "./resource-detail-screen"
import { PublishResourceScreen } from "./publish-resource-screen"

interface ResourcesScreenProps {
  onBack: () => void
}

const categoryLabels: Record<string, string> = {
  anxiety: "Anxiété",
  depression: "Dépression",
  stress: "Stress",
  family: "Famille",
  other: "Autre",
}

export function ResourcesScreen({ onBack }: ResourcesScreenProps) {
  const { user, accessToken } = useAuth()
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState("all")
  const [resources, setResources] = useState<Resource[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null)
  const [showPublish, setShowPublish] = useState(false)

  const canPublish = user?.role === "psychologue" && user.is_approved

  const loadResources = () => {
    if (!accessToken) return
    setIsLoading(true)
    setError(null)
    listResources(accessToken)
      .then(setResources)
      .catch(() => setError("Impossible de charger les ressources"))
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadResources()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accessToken])

  const categories = [
    { id: "all", label: "Tout" },
    ...Array.from(new Set(resources.map((r) => r.category))).map((id) => ({
      id,
      label: categoryLabels[id] ?? id,
    })),
  ]

  if (showPublish) {
    return (
      <PublishResourceScreen
        onBack={() => setShowPublish(false)}
        onPublished={() => {
          setShowPublish(false)
          loadResources()
        }}
      />
    )
  }

  if (selectedResource) {
    return <ResourceDetailScreen resource={selectedResource} onBack={() => setSelectedResource(null)} />
  }

  const filteredResources = resources.filter((resource) => {
    const matchesSearch =
      resource.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      resource.content.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesCategory = activeCategory === "all" || resource.category === activeCategory
    return matchesSearch && matchesCategory
  })

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <header className="px-4 py-3 flex items-center gap-3">
        <button onClick={onBack} className="p-2 -ml-2 hover:bg-muted rounded-full transition-colors">
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-semibold text-foreground flex-1">Ressources</h1>
        {canPublish && (
          <button
            onClick={() => setShowPublish(true)}
            className="w-9 h-9 rounded-full bg-primary text-primary-foreground flex items-center justify-center"
          >
            <Plus className="w-5 h-5" />
          </button>
        )}
      </header>

      <div className="flex-1 overflow-y-auto px-5 pb-28">
        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher..."
            className="pl-10 bg-muted border-none"
          />
        </div>

        {/* Categories */}
        <div className="flex gap-2 overflow-x-auto pb-4 -mx-5 px-5 scrollbar-hide">
          {categories.map((category) => (
            <button
              key={category.id}
              onClick={() => setActiveCategory(category.id)}
              className={`px-4 py-2 rounded-full text-sm whitespace-nowrap transition-colors ${
                activeCategory === category.id
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {category.label}
            </button>
          ))}
        </div>

        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        )}

        {error && <p className="text-sm text-destructive text-center py-4">{error}</p>}

        {/* Resources List */}
        {!isLoading && !error && (
          <div className="space-y-3">
            {filteredResources.map((resource) => {
              const authorInitials = (resource.author.name || "?")
                .split(" ")
                .map((part) => part[0])
                .join("")
                .slice(0, 2)
                .toUpperCase()

              return (
                <Card
                  key={resource.id}
                  className="border-none shadow-sm cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedResource(resource)}
                >
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                          resource.resource_type === "video"
                            ? "bg-accent/20 text-accent-foreground"
                            : "bg-primary/10 text-primary"
                        }`}
                      >
                        {resource.resource_type === "video" ? (
                          <Video className="w-6 h-6" />
                        ) : (
                          <BookOpen className="w-6 h-6" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium text-foreground leading-tight line-clamp-1">{resource.title}</h3>
                        {resource.content && (
                          <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{resource.content}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <span
                            className={`text-xs px-2 py-0.5 rounded-full ${
                              resource.resource_type === "video"
                                ? "bg-accent/20 text-accent-foreground"
                                : "bg-secondary text-secondary-foreground"
                            }`}
                          >
                            {resource.resource_type === "video" ? "Vidéo" : "Article"}
                          </span>
                        </div>

                        {/* Author attribution */}
                        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
                          <Avatar className="w-6 h-6">
                            <AvatarImage src={mediaUrl(resource.author.avatar) ?? undefined} />
                            <AvatarFallback className="bg-primary/20 text-primary text-[10px] font-semibold">
                              {authorInitials}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-xs font-medium text-foreground">{resource.author.name}</span>
                          {resource.author.is_approved && <ShieldCheck className="w-3.5 h-3.5 text-primary" />}
                          {resource.author.specialty && (
                            <span className="text-xs text-muted-foreground">· {resource.author.specialty}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}

        {!isLoading && !error && filteredResources.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground">Aucune ressource trouvée</p>
          </div>
        )}
      </div>
    </div>
  )
}
