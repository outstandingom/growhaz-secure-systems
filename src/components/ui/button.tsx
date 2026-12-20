import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium ring-offset-background transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "btn-chamfer rounded-none bg-[#134371] text-white hover:bg-[#0E3357] font-semibold shadow-sm hover:shadow-md",
        destructive: "btn-chamfer rounded-none bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "btn-chamfer-outline rounded-none font-semibold",
        secondary: "btn-chamfer rounded-none bg-[#F4F7FA] text-[#134371] border border-[#134371]/20 hover:bg-[#134371]/10 font-semibold",
        ghost: "text-[#134371] hover:bg-[#134371]/10 hover:text-[#134371]",
        link: "text-[#134371] underline-offset-4 hover:text-[#DB0D75] hover:underline",
        hero: "btn-chamfer rounded-none bg-[#DB0D75] hover:bg-[#B80A62] text-white font-bold tracking-wide shadow-md hover:shadow-lg hover:scale-[1.01] active:scale-[0.99]",
        heroOutline: "btn-chamfer-outline rounded-none font-bold tracking-wide",
        glow: "btn-chamfer rounded-none bg-[#DB0D75] hover:bg-[#B80A62] text-white font-bold tracking-wide shadow-[0_6px_18px_rgba(219,13,117,0.28)] hover:shadow-[0_8px_22px_rgba(184,10,98,0.36)]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-12 rounded-lg px-8 text-base",
        xl: "h-14 rounded-xl px-10 text-lg",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
