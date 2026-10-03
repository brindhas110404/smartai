"use client";

import { Zap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useProModal } from "@/hooks/use-pro-modal";

export const UpgradeButton = () => {
  const proModal = useProModal();
  return (
    <Button size="sm" variant="premium" onClick={proModal.onOpen}>
      Upgrade
      <Zap className="w-4 h-4 ml-1 fill-current" />
    </Button>
  );
};
