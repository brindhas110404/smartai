import { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface HeadingProps {
  title: string;
  description: string;
  icon: LucideIcon;
  iconColor?: string;
  bgColor?: string;
}

export const Heading = ({ title, description, icon: Icon, iconColor, bgColor }: HeadingProps) => (
  <div className="px-4 lg:px-8 flex items-center gap-x-4 mb-6">
    <div className={cn("p-2.5 w-fit rounded-xl", bgColor)}>
      <Icon className={cn("w-7 h-7", iconColor)} aria-hidden="true" />
    </div>
    <div>
      <h1 className="text-2xl md:text-3xl font-bold tracking-tight">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  </div>
);
