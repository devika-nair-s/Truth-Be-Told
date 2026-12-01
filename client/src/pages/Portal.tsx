import { useQuery } from "@tanstack/react-query";
import { TrustCard } from "@/components/TrustCard";
import { CrisisCategories } from "@/components/CrisisCategories";
import { LatestNews } from "@/components/LatestNews";
import { Skeleton } from "@/components/ui/skeleton";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { useState } from "react";
import type { TrustCard as TrustCardType, CrisisCategory } from "@shared/schema";
import type { NewsItem } from "@/components/LatestNews";

export default function Portal() {
  const [selectedCategory, setSelectedCategory] = useState<CrisisCategory | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: trustCards, isLoading } = useQuery<TrustCardType[]>({
    queryKey: ["/api/trust-cards", { category: selectedCategory, search: searchQuery }],
    refetchInterval: 10000,
  });

  const { data: news, isLoading: newsLoading } = useQuery<NewsItem[]>({
    queryKey: ["/api/news"],
    refetchInterval: 86400000, // Refetch every 24 hours
  });

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold">Public Information Portal</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Access verified information during crisis situations. All claims have been checked by our AI verification system.
          </p>
        </div>

        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search verified claims..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            data-testid="input-search-claims"
          />
        </div>

        <CrisisCategories
          selectedCategory={selectedCategory}
          onCategoryChange={setSelectedCategory}
        />

        {/* Latest News Section */}
        <div className="border-t pt-8">
          <LatestNews
            selectedCategory={selectedCategory}
            news={news || []}
            isLoading={newsLoading}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {isLoading ? (
            <>
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </>
          ) : trustCards && trustCards.length > 0 ? (
            trustCards.map((card) => <TrustCard key={card.claim.id} trustCard={card} />)
          ) : (
            <Card className="p-12 text-center col-span-full">
              <p className="text-muted-foreground">
                {searchQuery
                  ? "No claims match your search."
                  : "No verified claims available for this category yet."}
              </p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
