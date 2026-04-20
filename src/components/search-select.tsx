
"use client"

import * as React from "react"
import { Check, ChevronsUpDown, Search } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

export interface SearchSelectItem {
  id: string;
  label: string;
  image?: string;
  subLabel?: string;
}

interface SearchSelectProps {
  items: SearchSelectItem[];
  value?: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
  disabled?: boolean;
}

export function SearchSelect({
  items,
  value,
  onValueChange,
  placeholder = "Seleccionar...",
  searchPlaceholder = "Buscar...",
  emptyText = "No se encontraron resultados.",
  className,
  disabled = false,
}: SearchSelectProps) {
  const [open, setOpen] = React.useState(false)
  const [search, setSearch] = React.useState("")

  const filteredItems = React.useMemo(() => {
    if (!search) return items;
    return items.filter((item) =>
      item.label.toLowerCase().includes(search.toLowerCase()) ||
      item.subLabel?.toLowerCase().includes(search.toLowerCase())
    );
  }, [items, search]);

  const selectedItem = React.useMemo(
    () => items.find((item) => item.id === value),
    [items, value]
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className={cn("w-full justify-between h-11 bg-white", className)}
          disabled={disabled}
        >
          <div className="flex items-center gap-2 truncate">
            {selectedItem?.image && (
              <Avatar className="h-5 w-5 border">
                <AvatarImage src={selectedItem.image} className="object-contain" />
                <AvatarFallback className="text-[8px] font-bold">
                  {selectedItem.label[0]}
                </AvatarFallback>
              </Avatar>
            )}
            <span className="truncate">
              {selectedItem ? selectedItem.label : placeholder}
            </span>
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0" align="start">
        <div className="flex items-center border-b px-3">
          <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
          <Input
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="flex h-10 w-full border-0 bg-transparent py-3 text-sm outline-none focus-visible:ring-0"
          />
        </div>
        <ScrollArea className="h-[250px]">
          <div className="p-1">
            {filteredItems.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">{emptyText}</p>
            ) : (
              filteredItems.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "relative flex cursor-pointer select-none items-center rounded-sm px-2 py-2 text-sm outline-none hover:bg-accent transition-colors",
                    value === item.id && "bg-accent"
                  )}
                  onClick={() => {
                    onValueChange(item.id === value ? "" : item.id)
                    setOpen(false)
                    setSearch("")
                  }}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {item.image && (
                      <Avatar className="h-6 w-6 border">
                        <AvatarImage src={item.image} className="object-contain" />
                        <AvatarFallback className="text-[10px] font-bold">
                          {item.label[0]}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="flex flex-col truncate">
                      <span className="font-bold truncate">{item.label}</span>
                      {item.subLabel && (
                        <span className="text-[10px] text-muted-foreground truncate uppercase">
                          {item.subLabel}
                        </span>
                      )}
                    </div>
                  </div>
                  {value === item.id && <Check className="ml-auto h-4 w-4 text-primary" />}
                </div>
              ))
            )}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
