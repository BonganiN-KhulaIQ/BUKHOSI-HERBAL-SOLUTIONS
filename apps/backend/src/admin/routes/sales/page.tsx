import { defineRouteConfig } from "@medusajs/admin-sdk";
import { ChartBar } from "@medusajs/icons";
import { Container, Heading, Table, Text, Input, Button } from "@medusajs/ui";
import { useEffect, useState } from "react";

type Summary = {
  orders: number; revenue: number; average_order: number; unpaid_orders: number;
  by_day: { date: string; orders: number; revenue: number }[];
  top_products: { title: string; quantity: number; revenue: number }[];
  by_fulfilment: { method: string; orders: number; revenue: number }[];
};

const rand = (n: number) => `R${n.toFixed(2)}`;
const iso = (d: Date) => d.toISOString().slice(0, 10);

const SalesPage = () => {
  const [from, setFrom] = useState(iso(new Date(Date.now() - 30 * 86400000)));
  const [to, setTo] = useState(iso(new Date()));
  const [data, setData] = useState<Summary | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true); setError("");
    try {
      const r = await fetch(`/admin/sales-summary?from=${from}&to=${to}`, { credentials: "include" });
      const j = await r.json();
      if (!r.ok) throw new Error(j.message || "Could not load");
      setData(j.summary);
    } catch (e: any) { setError(e.message); setData(null); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  return (
    <div className="flex flex-col gap-y-4" data-testid="sales-page">
      <Container className="divide-y p-0">
        <div className="flex items-end justify-between px-6 py-4">
          <div>
            <Heading>Sales overview</Heading>
            <Text size="small" className="text-ui-fg-subtle">Counts paid orders only (payment confirmed by PayFast). Amounts in rand.</Text>
          </div>
          <div className="flex items-end gap-x-2">
            <div><Text size="xsmall">From</Text><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></div>
            <div><Text size="xsmall">To</Text><Input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></div>
            <Button onClick={load} isLoading={loading} data-testid="sales-refresh">Update</Button>
          </div>
        </div>
        {error && <Text className="px-6 py-4 text-ui-fg-error" data-testid="sales-error">{error}</Text>}
        {data && (
          <div className="grid grid-cols-4 gap-4 px-6 py-4" data-testid="sales-kpis">
            <div><Text size="small" className="text-ui-fg-subtle">Paid orders</Text><Heading data-testid="kpi-orders">{data.orders}</Heading></div>
            <div><Text size="small" className="text-ui-fg-subtle">Revenue</Text><Heading data-testid="kpi-revenue">{rand(data.revenue)}</Heading></div>
            <div><Text size="small" className="text-ui-fg-subtle">Average order</Text><Heading>{rand(data.average_order)}</Heading></div>
            <div><Text size="small" className="text-ui-fg-subtle">Unpaid / cancelled orders</Text><Heading>{data.unpaid_orders}</Heading></div>
          </div>
        )}
      </Container>
      {data && (
        <>
          <Container className="p-0"><div className="px-6 py-4"><Heading level="h2">Best sellers</Heading></div>
            <Table><Table.Header><Table.Row><Table.HeaderCell>Product</Table.HeaderCell><Table.HeaderCell>Sold</Table.HeaderCell><Table.HeaderCell>Revenue</Table.HeaderCell></Table.Row></Table.Header>
              <Table.Body>{data.top_products.map((p) => <Table.Row key={p.title}><Table.Cell>{p.title}</Table.Cell><Table.Cell>{p.quantity}</Table.Cell><Table.Cell>{rand(p.revenue)}</Table.Cell></Table.Row>)}
                {!data.top_products.length && <Table.Row><Table.Cell>No paid orders in this period</Table.Cell><Table.Cell>{""}</Table.Cell><Table.Cell>{""}</Table.Cell></Table.Row>}</Table.Body></Table></Container>
          <Container className="p-0"><div className="px-6 py-4"><Heading level="h2">Collection and delivery</Heading></div>
            <Table><Table.Header><Table.Row><Table.HeaderCell>Method</Table.HeaderCell><Table.HeaderCell>Orders</Table.HeaderCell><Table.HeaderCell>Revenue</Table.HeaderCell></Table.Row></Table.Header>
              <Table.Body>{data.by_fulfilment.map((f) => <Table.Row key={f.method}><Table.Cell>{f.method}</Table.Cell><Table.Cell>{f.orders}</Table.Cell><Table.Cell>{rand(f.revenue)}</Table.Cell></Table.Row>)}</Table.Body></Table></Container>
          <Container className="p-0"><div className="px-6 py-4"><Heading level="h2">By day</Heading></div>
            <Table><Table.Header><Table.Row><Table.HeaderCell>Date</Table.HeaderCell><Table.HeaderCell>Orders</Table.HeaderCell><Table.HeaderCell>Revenue</Table.HeaderCell></Table.Row></Table.Header>
              <Table.Body>{data.by_day.map((d) => <Table.Row key={d.date}><Table.Cell>{d.date}</Table.Cell><Table.Cell>{d.orders}</Table.Cell><Table.Cell>{rand(d.revenue)}</Table.Cell></Table.Row>)}</Table.Body></Table></Container>
        </>
      )}
    </div>
  );
};

export const config = defineRouteConfig({ label: "Sales overview", icon: ChartBar });
export default SalesPage;
