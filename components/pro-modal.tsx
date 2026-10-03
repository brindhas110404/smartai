"use client";

import { Check, Zap } from "lucide-react";
import { TOOLS } from "@/lib/tools";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useProModal } from "@/hooks/use-pro-modal";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import axios from "axios";
import { useState } from "react";
import toast from "react-hot-toast";

const tools = TOOLS.map((tool) => ({ ...tool, label: `Unlimited ${tool.label}` }));


export const ProModal = () => {
    const proModal = useProModal();
    const [loading, setLoading] = useState(false);

    const onSubscribe = async () => {
        try {
            setLoading(true);
            const response = axios.get("/api/stripe");

            window.location.href = (await response).data.url;
        } catch (error) {
            toast.error("Something went wrong");
        } finally {
            setLoading(false);
        }

    }


    return(
        <div>
            <Dialog open={proModal.isOpen} onOpenChange={proModal.onClose}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle className="flex justify-center items-center flex-col gap-y-4 pb-2">
                            <div className="flex items-center gap-x-2 font-bold py-1">
                                Upgrade to SmartAI
                                <Badge variant={"premium"} className="text-sm py-1">
                                    Pro
                                </Badge>
                            </div>
                        </DialogTitle>
                        <DialogDescription className="text-center pt-2 space-y-2 text-foreground font-medium">
                                {tools.map((tool) => (
                                    <div key={tool.label} className="py-2.5 px-1 border-b last:border-b-0 flex items-center justify-between">
                                        <div className="flex items-center gap-x-4">
                                            <div className={cn("p-2 w-fit rounded-md", tool.bgColor)}>
                                               <tool.icon className={cn("w-6 h-6", tool.color)} /> 
                                            </div>
                                            <div className="font-semibold text-sm">
                                                {tool.label}
                                            </div>
                                        </div>
                                        <Check className="text-signal w-5 h-5" />
                                    </div>
                                ))}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button disabled={loading} onClick={onSubscribe} size="lg" variant="premium" className="w-full">
                            Upgrade
                            <Zap className="w-4 h-4 ml-2 fill-current" />
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}