import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { CrisisCategory } from "@shared/schema";

interface CrisisCategoriesProps {
  selectedCategory: CrisisCategory | "all";
  onCategoryChange: (category: CrisisCategory | "all") => void;
}

export function CrisisCategories({ selectedCategory, onCategoryChange }: CrisisCategoriesProps) {
  return (
    <Tabs value={selectedCategory} onValueChange={(value) => onCategoryChange(value as any)}>
      <TabsList className="h-12 w-full justify-start overflow-x-auto" data-testid="tabs-categories">
        <TabsTrigger value="all" className="px-6" data-testid="tab-all">
          All Claims
        </TabsTrigger>
        <TabsTrigger value="disaster" className="px-6" data-testid="tab-disaster">
          Disasters
        </TabsTrigger>
        <TabsTrigger value="health" className="px-6" data-testid="tab-health">
          Health
        </TabsTrigger>
        <TabsTrigger value="social" className="px-6" data-testid="tab-social">
          Social
        </TabsTrigger>
      </TabsList>
    </Tabs>
  );
}
