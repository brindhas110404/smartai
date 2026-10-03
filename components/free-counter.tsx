"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MAX_FREE_COUNTS } from "@/constants";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Zap } from "lucide-react";
import { useProModal } from "@/hooks/use-pro-modal";

interface FreeCounterProps {
    apiLimitCount: number;
    isPro: boolean;
};


export const FreeCounter = ({
    apiLimitCount = 0,
    isPro = false,
}: FreeCounterProps) => {
    const proModal = useProModal();
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) {
        return null;
    }

    if (isPro) {
        return null;
    }

    return (
        <div className="px-2">
            <Card className="bg-white/[0.06] border border-white/10 text-white">
                <CardContent className="py-5">
                    <div className="text-sm mb-4 space-y-2">
                        <p className="tabular-nums">
                            {apiLimitCount} of {MAX_FREE_COUNTS} free requests used
                        </p>
                        <Progress className="h-2 bg-white/10"
                        value={(apiLimitCount / MAX_FREE_COUNTS) * 100 }>
                        </Progress>
                    </div>
                    <Button onClick={proModal.onOpen} className="w-full" variant="premium">
                        Upgrade to Pro
                        <Zap className="w-4 h-4 ml-2 fill-current"/>
                    </Button>
                </CardContent>
            </Card>
        </div>
    )
}