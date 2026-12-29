"use client";

import * as React from "react";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Search, X, ChevronRight, User, ShoppingBag, CreditCard, Truck, Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { searchService } from "@/services/search.service";
import type { SearchCategory, SearchResult } from "@/types";
import { useRouter } from "next/navigation";

interface GlobalSearchProps {
  onClose: () => void;
  fullScreen?: boolean;
}

const categoryIcons = {
  Customers: <User className="h-4 w-4" />,
  Orders: <ShoppingBag className="h-4 w-4" />,
  Payments: <CreditCard className="h-4 w-4" />,
  Deliveries: <Truck className="h-4 w-4" />,
  Measurements: <Ruler className="h-4 w-4" />,
};

const typeRoutes: Record<string, string> = {
  customer: "/customers",
  order: "/orders",
  payment: "/payments",
  delivery: "/orders", // Using orders page for delivery details
  measurement: "/measurements",
};

export function GlobalSearch({ onClose, fullScreen = false }: GlobalSearchProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [focusedCategoryIndex, setFocusedCategoryIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  const router = useRouter();

  // Flatten results for keyboard navigation
  const flatResults = useMemo(() => {
    const flat: { categoryIndex: number; resultIndex: number; result: SearchResult }[] = [];
    results.forEach((category, catIdx) => {
      category.results.forEach((result, resIdx) => {
        flat.push({ categoryIndex: catIdx, resultIndex: resIdx, result });
      });
    });
    return flat;
  }, [results]);

  const totalResults = flatResults.length;

  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const data = await searchService.search(searchQuery);
      setResults(data);
      setSelectedIndex(-1);
      setFocusedCategoryIndex(0);
    } catch (error) {
      console.error("Search failed:", error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    debounceRef.current = setTimeout(() => {
      performSearch(query);
    }, 200);
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [query, performSearch]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case "Escape":
        onClose();
        break;
      case "ArrowDown":
        e.preventDefault();
        if (totalResults > 0) {
          setSelectedIndex((prev) => (prev < totalResults - 1 ? prev + 1 : 0));
        }
        break;
      case "ArrowUp":
        e.preventDefault();
        if (totalResults > 0) {
          setSelectedIndex((prev) => (prev > 0 ? prev - 1 : totalResults - 1));
        }
        break;
      case "Enter":
        e.preventDefault();
        if (selectedIndex >= 0 && flatResults[selectedIndex]) {
          const { result } = flatResults[selectedIndex];
          router.push(result.route);
          onClose();
        }
        break;
      case "Tab":
        // Allow default tab behavior
        break;
    }
  };

  const handleResultClick = (result: SearchResult) => {
    router.push(result.route);
    onClose();
  };

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setSelectedIndex(-1);
    inputRef.current?.focus();
  };

  if (query && query.length < 2 && !loading) {
    return (
      <div
        className={cn(
          "bg-bg-card rounded-xl shadow-lg border border-input-border overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200",
          fullScreen ? "fixed inset-0 z-50 flex flex-col" : "fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full md:w-96 max-h-[85vh]"
        )}
      >
        <div className="p-4 border-b border-input-border flex items-center gap-2">
          <button
            onClick={onClose}
            className="p-1 rounded text-muted-text hover:bg-bg-input hover:text-foreground transition-colors"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
          <Search className="h-5 w-5 text-muted-text" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={query.length < 2 ? "Search customers, orders, payments... (minimum 2 characters)" : "Search customers, orders, payments, deliveries, measurements..."}
            className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-text"
            autoComplete="off"
          />
          {query && (
            <button
              onClick={handleClear}
              className="p-1 rounded text-muted-text hover:text-foreground hover:bg-bg-input"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div className="max-h-96 overflow-y-auto p-4">
          <div className="flex flex-col items-center justify-center h-32 text-muted-text">
            <Search className="h-8 w-8 mb-2 text-muted-text" />
            <p className="text-sm">Type at least 2 characters to search</p>
            <p className="text-xs text-muted-text mt-1">
              Search across customers, orders, payments, deliveries, and measurements
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "bg-bg-card rounded-xl shadow-lg border border-input-border overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200",
        fullScreen ? "fixed inset-0 z-50 flex flex-col" : "fixed top-16 left-1/2 -translate-x-1/2 z-50 w-full md:w-96 max-h-[85vh]"
      )}
    >
      {/* Search Input */}
      <div className="p-4 border-b border-input-border flex items-center gap-2">
        <Search className="h-5 w-5 text-muted-text" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search customers, orders, payments, deliveries, measurements..."
          className="flex-1 bg-transparent border-none outline-none text-sm placeholder:text-muted-text"
          autoComplete="off"
          aria-label="Global search"
          aria-expanded={results.length > 0}
          aria-controls="search-results"
        />
        {query && (
          <button
            onClick={handleClear}
            className="p-1 rounded text-muted-text hover:text-foreground hover:bg-bg-input"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Results */}
      <div
        ref={listRef}
        id="search-results"
        className="max-h-96 overflow-y-auto"
        role="listbox"
        aria-label="Search results"
      >
        {loading && (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-accent-gold border-t-transparent mx-auto mb-2" />
            <p className="text-sm text-muted-text">Searching...</p>
          </div>
        )}

        {!loading && query.length >= 2 && results.length === 0 && (
          <div className="p-8 text-center">
            <Search className="h-12 w-12 text-muted-text mx-auto mb-3" />
            <p className="text-muted-text text-sm">No results found for "{query}"</p>
            <p className="text-muted-text text-xs mt-1">Try a different search term</p>
          </div>
        )}

        {!loading && results.length > 0 && (
          <ul className="divide-y divide-bg-border" role="list">
            {results.map((category, catIdx) => (
              <li key={category.category}>
                <div className="px-4 py-2 bg-bg-input border-b border-input-border">
                  <div className="flex items-center gap-2 text-xs font-semibold text-secondary-text uppercase tracking-wider">
                    {categoryIcons[category.category as keyof typeof categoryIcons] || <Search className="h-4 w-4" />}
                    {category.category} ({category.results.length})
                  </div>
                </div>
                {category.results.map((result, resIdx) => {
                  const flatIdx = flatResults.findIndex(
                    (r) => r.categoryIndex === catIdx && r.resultIndex === resIdx
                  );
                  const isSelected = flatIdx === selectedIndex;
                  return (
                    <li
                      key={result.id}
                      className={cn(
                        "p-3 hover:bg-bg-input transition-colors cursor-pointer group",
                        isSelected && "bg-accent-gold/10 outline-none ring-1 ring-accent-gold/30"
                      )}
                      onClick={() => handleResultClick(result)}
                      onMouseEnter={() => setSelectedIndex(flatIdx)}
                      role="option"
                      aria-selected={isSelected}
                      tabIndex={isSelected ? 0 : -1}
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-bg-input flex items-center justify-center text-secondary-text">
                          {categoryIcons[category.category as keyof typeof categoryIcons] || <Search className="h-4 w-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="font-medium text-foreground text-sm truncate">{result.title}</p>
                            <ChevronRight className="h-4 w-4 text-muted-text group-hover:text-accent-gold transition-colors flex-shrink-0" />
                          </div>
                          <p className="text-sm text-secondary-text mt-0.5 truncate">{result.subtitle}</p>
                          {result.description && (
                            <p className="text-xs text-muted-text mt-0.5 truncate">{result.description}</p>
                          )}
                        </div>
                      </div>
                    </li>
                  );
                })}
              </li>
            ))}
          </ul>
        )}

        {!loading && !query && (
          <div className="p-8 text-center">
            <Search className="h-12 w-12 text-muted-text mx-auto mb-3" />
            <p className="text-muted-text text-sm">Search across all records</p>
            <p className="text-muted-text text-xs mt-1">
              Customers, orders, payments, deliveries, measurements
            </p>
          </div>
        )}
      </div>

      {/* Footer with keyboard hint */}
      {(results.length > 0 || (query.length >= 2 && !loading)) && (
        <div className="p-2 border-t border-input-border bg-bg-input flex items-center justify-between text-xs text-muted-text">
          <span>â†‘â†“ Navigate â€¢ Enter Open â€¢ Esc Close</span>
          {totalResults > 0 && <span>{totalResults} result{totalResults !== 1 ? "s" : ""}</span>}
        </div>
      )}
    </div>
  );
}


