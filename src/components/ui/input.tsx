import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-[#134371]/20 bg-white px-3 py-2 text-base text-[#134371] ring-offset-white file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-[#134371] placeholder:text-[#546E8A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#134371] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
