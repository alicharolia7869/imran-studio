"use client";

import * as React from "react";
import * as MenuPrimitive from "@radix-ui/react-menu";
import { MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const Menu = MenuPrimitive.Root;

const MenuAnchor = MenuPrimitive.Anchor;

type MenuContentProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Content>;

const MenuContent = React.forwardRef<
  React.ElementRef<typeof MenuPrimitive.Content>,
  MenuContentProps
>(
  ({ className, children, ...props }, ref) => (
    <MenuPrimitive.Content
      ref={ref}
      className={cn(
        "min-w-[180px] rounded-md border border-input-border bg-bg-card py-1 text-secondary-text shadow-lg data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
        className
      )}
      {...props}
    >
      {children}
    </MenuPrimitive.Content>
  )
);
MenuContent.displayName = MenuPrimitive.Content.displayName;

type MenuItemProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Item>;

const MenuItem = React.forwardRef<
  React.ElementRef<typeof MenuPrimitive.Item>,
  MenuItemProps
>(
  ({ className, children, ...props }, ref) => (
    <MenuPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none focus:bg-accent-gold focus:text-button-text data-[disabled]:pointer-events-none data-[disabled]:opacity-50",
        className
      )}
      {...props}
    >
      <span className="absolute left-1 flex h-3.5 w-3.5 items-center justify-center opacity-0">
        <MenuPrimitive.ItemIndicator className="text-button-text" />
      </span>
      {children}
    </MenuPrimitive.Item>
  )
);
MenuItem.displayName = MenuPrimitive.Item.displayName;

type MenuSeparatorProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Separator>;

const MenuSeparator = React.forwardRef<
  React.ElementRef<typeof MenuPrimitive.Separator>,
  MenuSeparatorProps
>(
  ({ className, ...props }, ref) => (
    <MenuPrimitive.Separator
      ref={ref}
      className={cn("-mx-1 h-px bg-border-color", className)}
      {...props}
    />
  )
);
MenuSeparator.displayName = MenuPrimitive.Separator.displayName;

type MenuLabelProps = React.ComponentPropsWithoutRef<typeof MenuPrimitive.Label>;

const MenuLabel = React.forwardRef<
  React.ElementRef<typeof MenuPrimitive.Label>,
  MenuLabelProps
>(
  ({ className, ...props }, ref) => (
    <MenuPrimitive.Label
      ref={ref}
      className={cn("px-2 py-1.5 text-xs font-semibold text-muted-text", className)}
      {...props}
    />
  )
);
MenuLabel.displayName = MenuPrimitive.Label.displayName;

interface ActionMenuProps {
  items: Array<{
    label: string;
    onClick: () => void;
    icon?: React.ReactNode;
    variant?: "default" | "destructive";
    separator?: boolean;
  }>;
  className?: string;
}

export function ActionMenu({ items, className }: ActionMenuProps) {
  return (
    <Menu>
      <MenuAnchor asChild>
        <Button variant="outline" size="sm" className={cn("h-8 w-8 p-0", className)}>
          <MoreHorizontal className="h-4 w-4 text-secondary-text" />
        </Button>
      </MenuAnchor>
      <MenuContent>
        {items.map((item, i) => {
          if (item.separator) {
            return <MenuSeparator key={i} />;
          }
          return (
            <MenuItem
              key={i}
              onClick={item.onClick}
              className={item.variant === "destructive" ? "text-danger-500" : undefined}
            >
              {item.icon}
              <span className="pl-2">{item.label}</span>
            </MenuItem>
          );
        })}
      </MenuContent>
    </Menu>
  );
}
