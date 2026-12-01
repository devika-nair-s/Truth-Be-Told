import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ExternalLink, Newspaper, ChevronLeft, ChevronRight } from "lucide-react";
import { useState, useEffect } from "react";
import useEmblaCarousel from "embla-carousel-react";
import type { CrisisCategory } from "@shared/schema";

export interface NewsItem {
  id: string;
  title: string;
  description: string;
  source: string;
  category: CrisisCategory | "general";
  date: string;
  url: string;
}

interface LatestNewsProps {
  selectedCategory: CrisisCategory | "all";
  news: NewsItem[];
  isLoading: boolean;
}

export function LatestNews({ selectedCategory, news, isLoading }: LatestNewsProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: true, align: "start" });
  const [prevBtnDisabled, setPrevBtnDisabled] = useState(true);
  const [nextBtnDisabled, setNextBtnDisabled] = useState(true);

  // Filter news based on category
  let filteredNews = news;
  if (selectedCategory !== "all") {
    // Show general news + category-specific news
    filteredNews = news.filter(
      (n) => n.category === "general" || n.category === selectedCategory
    );
  }

  // Sort: general news first, then by date
  const sortedNews = [...filteredNews].sort((a, b) => {
    if (a.category === "general" && b.category !== "general") return -1;
    if (a.category !== "general" && b.category === "general") return 1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  const scrollPrev = () => emblaApi && emblaApi.scrollPrev();
  const scrollNext = () => emblaApi && emblaApi.scrollNext();

  const onSelect = () => {
    if (!emblaApi) return;
    setPrevBtnDisabled(!emblaApi.canScrollPrev());
    setNextBtnDisabled(!emblaApi.canScrollNext());
  };

  useEffect(() => {
    if (!emblaApi) return;
    onSelect();
    emblaApi.on("select", onSelect);
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Newspaper className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Latest News</h3>
        </div>
        <Card className="p-4 h-64 bg-muted/50 animate-pulse" />
      </div>
    );
  }

  if (sortedNews.length === 0) {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Newspaper className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Latest News</h3>
        </div>
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">No news available for this category</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-primary" />
          <h3 className="text-lg font-semibold">Latest News</h3>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={scrollPrev}
            disabled={prevBtnDisabled}
            data-testid="button-carousel-prev"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={scrollNext}
            disabled={nextBtnDisabled}
            data-testid="button-carousel-next"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex gap-4">
          {sortedNews.map((item) => (
            <div key={item.id} className="flex-[0_0_100%] min-w-0 md:flex-[0_0_50%] lg:flex-[0_0_33.333%]">
              <Card
                className="h-full p-4 hover-elevate transition-all cursor-pointer flex flex-col"
                onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                data-testid={`news-card-${item.id}`}
              >
                <div className="space-y-2 flex-1 flex flex-col">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1">
                      <h4 className="font-semibold leading-tight text-sm md:text-base line-clamp-3" data-testid={`news-title-${item.id}`}>
                        {item.title}
                      </h4>
                    </div>
                    <ExternalLink className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
                  </div>

                  <div className="flex items-center gap-2 flex-wrap mt-2">
                    <Badge
                      variant="outline"
                      className="text-xs capitalize"
                      data-testid={`news-category-${item.id}`}
                    >
                      {item.category}
                    </Badge>
                    <span className="text-xs text-muted-foreground" data-testid={`news-source-${item.id}`}>
                      {item.source}
                    </span>
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-2 mt-2 flex-1">
                    {item.description}
                  </p>

                  {expandedId === item.id && (
                    <div className="pt-3 border-t mt-auto animate-in fade-in-50">
                      <p className="text-xs text-muted-foreground leading-relaxed mb-2">
                        {item.description}
                      </p>
                      <a
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-medium text-primary hover:underline inline-block"
                        data-testid={`news-link-${item.id}`}
                      >
                        Read full article →
                      </a>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          ))}
        </div>
      </div>

      <div className="text-xs text-muted-foreground text-center">
        Showing {sortedNews.length} news item{sortedNews.length !== 1 ? "s" : ""}
      </div>
    </div>
  );
}
