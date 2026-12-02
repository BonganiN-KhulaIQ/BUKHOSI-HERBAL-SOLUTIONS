import { defineWidgetConfig } from "@medusajs/admin-sdk";
import { Container, Heading, Select, Text, Badge, toast } from "@medusajs/ui";
import { useEffect, useState } from "react";

type Status = "approved" | "pending_review" | "restricted";
const LABEL: Record<Status, string> = { approved: "Approved for sale", pending_review: "Pending review", restricted: "Restricted (cannot be sold)" };
const COLOR: Record<Status, "green" | "orange" | "red"> = { approved: "green", pending_review: "orange", restricted: "red" };

const ComplianceWidget = ({ data }: { data: { id: string; status?: string; metadata?: Record<string, unknown> | null } }) => {
  const [status, setStatus] = useState<Status>("pending_review");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const s = data.metadata?.compliance_status;
    setStatus(s === "approved" || s === "restricted" || s === "pending_review" ? s : "pending_review");
  }, [data.metadata]);

  const save = async (next: Status) => {
    setSaving(true);
    try {
      const r = await fetch(`/admin/products/${data.id}`, {
        method: "POST", credentials: "include", headers: { "content-type": "application/json" },
        // Restricting a product also takes it off the shop (draft) in the same step.
        body: JSON.stringify(next === "restricted" ? { status: "draft", metadata: { compliance_status: next } } : { metadata: { compliance_status: next } }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.message || "Could not save");
      setStatus(next);
      toast.success(next === "restricted" ? "Restricted: product removed from the shop (set to draft)" : `Selling status: ${LABEL[next]}`);
    } catch (e: any) { toast.error(e.message); } finally { setSaving(false); }
  };

  return (
    <Container className="divide-y p-0" data-testid="compliance-widget">
      <div className="flex items-center justify-between px-6 py-4">
        <Heading level="h2">Selling status</Heading>
        <Badge color={COLOR[status]} data-testid="compliance-badge">{LABEL[status]}</Badge>
      </div>
      <div className="flex flex-col gap-y-2 px-6 py-4">
        <Select value={status} onValueChange={(v) => save(v as Status)} disabled={saving}>
          <Select.Trigger data-testid="compliance-select"><Select.Value /></Select.Trigger>
          <Select.Content>
            {(Object.keys(LABEL) as Status[]).map((s) => <Select.Item key={s} value={s}>{LABEL[s]}</Select.Item>)}
          </Select.Content>
        </Select>
        <Text size="small" className="text-ui-fg-subtle">
          Only "Approved" products sell on the live shop. "Pending review" products can be bought only while payments are in test mode. "Restricted" products are taken off the shop and can never be bought or published.
        </Text>
      </div>
    </Container>
  );
};

export const config = defineWidgetConfig({ zone: "product.details.side.after" });
export default ComplianceWidget;
