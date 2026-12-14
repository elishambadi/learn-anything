"use client";

import { Printer } from "lucide-react";
import { Button } from "@/ui/components/button";

export function PrintButton() {
  return (
    <Button variant="secondary" size="sm" onClick={() => window.print()}>
      <Printer className="h-3.5 w-3.5" />
      Print
    </Button>
  );
}
