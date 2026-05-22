import { useListUsers, useListShipments, useListTickets, useListInvoices } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export default function AdminCustomers() {
  const { data: users = [] } = useListUsers();
  const { data: shipments = [] } = useListShipments();
  const { data: tickets = [] } = useListTickets();
  const { data: invoices = [] } = useListInvoices();

  const customers = users.filter((user) => user.role === "user");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-display font-bold tracking-tight">Customer Accounts</h1>
        <p className="mt-2 text-muted-foreground">A support-facing view of customer activity, order volume, and issue load.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {customers.map((customer) => {
          const customerShipments = shipments.filter((shipment) => shipment.customerId === customer.id);
          const customerTickets = tickets.filter((ticket) => ticket.customerId === customer.id);
          const customerInvoices = invoices.filter((invoice) => invoice.customerId === customer.id);
          const spend = customerInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);

          return (
            <Card key={customer.id} className="border-border bg-card">
              <CardHeader className="border-b border-border/50">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl">{customer.company}</CardTitle>
                    <p className="mt-1 text-sm text-muted-foreground">{customer.name} · {customer.email}</p>
                  </div>
                  <Badge variant="secondary">{customer.region}</Badge>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 p-6 sm:grid-cols-3">
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Shipments</p>
                  <p className="mt-2 text-2xl font-display font-bold">{customerShipments.length}</p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Open Tickets</p>
                  <p className="mt-2 text-2xl font-display font-bold">
                    {customerTickets.filter((ticket) => ticket.status === "open" || ticket.status === "in_progress").length}
                  </p>
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider text-muted-foreground">Lifetime Billings</p>
                  <p className="mt-2 text-2xl font-display font-bold">${spend.toLocaleString()}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
