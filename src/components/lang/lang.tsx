import { SelectLangs } from "@/components/lang/select-langs";
import { useEffect, useRef, useState } from "react";

const Lang = () => {
    const [open, setOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const clearCloseTimer = () => {
        if (closeTimerRef.current) {
            clearTimeout(closeTimerRef.current);
            closeTimerRef.current = null;
        }
    };

    const handleMouseEnter = () => {
        clearCloseTimer();
        setOpen(true);
    };

    const handleMouseLeave = () => {
        clearCloseTimer();
        closeTimerRef.current = setTimeout(() => {
            setOpen(false);
        }, 150);
    };

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (
                containerRef.current &&
                !containerRef.current.contains(event.target as Node)
            ) {
                clearCloseTimer();
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            clearCloseTimer();
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    return (
        <div
            ref={containerRef}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            className="relative"
        >
            <SelectLangs
                open={open}
                onToggle={() => {
                    clearCloseTimer();
                    setOpen((prev) => !prev);
                }}
                onClose={() => {
                    clearCloseTimer();
                    setOpen(false);
                }}
            />
        </div>
    );
};

export default Lang;