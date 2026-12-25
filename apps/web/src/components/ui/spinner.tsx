import { LoaderCircleIcon } from "~/components/appIcons";
import { cva, type VariantProps } from "class-variance-authority";
import { observeVisibleAnimation } from "~/lib/visibleAnimation";
import { cn } from "~/lib/utils";

// No default size: inside a Button the parent's svg rule sizes the glyph.
const spinnerVariants = cva("motion-safe:visible-animate-spin", {
  variants: {
    size: {
      xs: "size-3",
      sm: "size-3.5",
      md: "size-4",
      lg: "size-5",
    },
    tone: {
      current: "",
      muted: "text-muted-foreground",
    },
  },
  defaultVariants: { tone: "current" },
});

// Fluent icons force role="img" on a labelled glyph, which hides the loading status.
function attachStatusSpinner(element: SVGSVGElement | null) {
  element?.setAttribute("role", "status");
  return observeVisibleAnimation(element);
}

function Spinner({
  className,
  size,
  tone,
  ...props
}: React.ComponentPropsWithoutRef<typeof LoaderCircleIcon> & VariantProps<typeof spinnerVariants>) {
  return (
    <LoaderCircleIcon
      aria-label="Loading"
      ref={attachStatusSpinner}
      className={cn(spinnerVariants({ size, tone }), className)}
      {...props}
    />
  );
}

export { Spinner };
