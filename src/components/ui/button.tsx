import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-[15px] font-semibold ring-offset-white transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134371] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-[#134371] text-white border-[1.5px] border-[#134371] hover:bg-[#0D2F52] hover:border-[#0D2F52] hover:-translate-y-[1px] shadow-sm",
        destructive: "bg-destructive text-destructive-foreground border-[1.5px] border-destructive hover:bg-destructive/90",
        outline: "border-[1.5px] border-[#134371] bg-transparent text-[#134371] hover:bg-[#134371] hover:text-white",
        secondary: "border-[1.5px] border-[#134371]/30 bg-[#F4F7FA] text-[#134371] hover:bg-[#134371] hover:text-white hover:border-[#134371]",
        ghost: "border-[1.5px] border-transparent text-[#134371] hover:bg-[#134371]/10 hover:border-[#134371]/25",
        link: "text-[#134371] underline-offset-4 hover:text-[#DB0D75] hover:underline",
        hero: "bg-[#DB0D75] hover:bg-[#B80A62] text-white border-none hover:-translate-y-[1px] shadow-sm hover:shadow-md",
        heroOutline: "border-[1.5px] border-[#134371] bg-transparent text-[#134371] hover:bg-[#134371] hover:text-white",
        glow: "bg-[#DB0D75] hover:bg-[#B80A62] text-white border-none hover:-translate-y-[1px] shadow-[0_6px_18px_rgba(219,13,117,0.28)] hover:shadow-[0_8px_22px_rgba(184,10,98,0.36)]",
      },
      size: {
        default: "h-10 px-5 py-2 text-sm",
        sm: "h-9 rounded-[6px] px-3.5 text-sm",
        lg: "h-11 rounded-[6px] px-6 text-[15px]",
        xl: "h-12 rounded-[6px] px-7 text-[15px]",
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
