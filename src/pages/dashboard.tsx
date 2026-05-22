import { useGetDashboardSummary, useListShipments } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { Package, Truck, CheckCircle2, DollarSign, Activity, ArrowRight, Plus, FileText, MapPin, LifeBuoy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useAuth } from "@/lib/auth";

export default function Dashboard() {
  const { user } = useAuth();
  const customerId = user?.id;
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary({ customerId });
  const { data: recentShipments, isLoading: isLoadingShipments } = useListShipments({ status: "in_transit", customerId });

  const stats = [
    { label: "Active Shipments", value: summary?.activeShipments, icon: Truck, color: "text-primary", bg: "bg-primary/10" },
    { label: "Delivered", value: summary?.deliveredShipments, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-500/10" },
    { label: "Total Spent", value: summary ? `$${summary.totalSpent.toLocaleString()}` : undefined, icon: DollarSign, color: "text-blue-500", bg: "bg-blue-500/10" },
    { label: "Total Shipments", value: summary?.totalShipments, icon: Package, color: "text-muted-foreground", bg: "bg-secondary" },
  ];

  return (
    <div className="animate-in space-y-8 fade-in duration-500">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="rounded-[1.75rem] border-2 border-primary/20 bg-card/90 px-5 py-5 shadow-sm sm:px-6">
          <p className="text-sm font-medium text-primary">Hi, {user?.name}</p>
          <h1 className="mt-1 text-3xl font-display font-bold tracking-tight text-foreground">Welcome back</h1>
          <p className="mt-2 text-muted-foreground">Manage shipments, billing, and support requests for {user?.company} from one place.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/shipments">
            <Button variant="outline" className="border-border hover:bg-secondary">
              View All Shipments
            </Button>
          </Link>
          <Link href="/shipments/new">
            <Button className="bg-primary font-medium text-primary-foreground hover:bg-primary/90">
              <Plus className="mr-2 h-4 w-4" /> New Request
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Card key={stat.label} className="border-border bg-card shadow-sm transition-colors hover:border-muted-foreground/30">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="mb-1 text-sm font-medium text-muted-foreground">{stat.label}</p>
                {isLoadingSummary ? <Skeleton className="h-8 w-24 bg-secondary" /> : <p className="text-3xl font-display font-bold">{stat.value || 0}</p>}
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="col-span-1 border-2 border-slate-300 bg-card shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between border-b border-border/50 pb-2">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Activity className="h-4 w-4 text-primary" /> Active In-Transit
            </CardTitle>
            <Link href="/shipments" className="flex items-center gap-1 text-sm text-primary hover:underline">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="p-0">
            {isLoadingShipments ? (
              <div className="space-y-4 p-6">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-16 w-full bg-secondary" />
                ))}
              </div>
            ) : recentShipments?.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground">
                <Truck className="mx-auto mb-3 h-12 w-12 opacity-20" />
                <p>No shipments currently in transit.</p>
              </div>
            ) : (
              <div className="divide-y divide-border/50">
                {recentShipments?.slice(0, 5).map((shipment) => (
                  <div key={shipment.id} className="flex flex-col justify-between gap-4 p-4 transition-colors hover:bg-secondary/50 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                      <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border bg-secondary sm:mt-0">
                        <Package className="h-5 w-5 text-muted-foreground" />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center gap-2">
                          <Link href={`/shipments/${shipment.id}`} className="font-medium transition-colors hover:text-primary">
                            {shipment.trackingNumber}
                          </Link>
                          <Badge variant="outline" className="border-primary/20 bg-primary/10 text-[10px] font-semibold uppercase text-primary">
                            {shipment.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <p className="flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="block max-w-[120px] truncate sm:max-w-[200px]" title={shipment.pickupAddress}>{shipment.pickupAddress.split(",")[0]}</span>
                          <ArrowRight className="h-3 w-3 shrink-0" />
                          <span className="block max-w-[120px] truncate sm:max-w-[200px]" title={shipment.destinationAddress}>{shipment.destinationAddress.split(",")[0]}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-row items-center justify-between sm:flex-col sm:items-end sm:justify-center">
                      <span className="text-sm font-semibold">${shipment.price.toFixed(2)}</span>
                      <span className="text-xs text-muted-foreground">Est. {format(new Date(shipment.estimatedDelivery), "MMM d")}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1 border-2 border-primary/25 bg-card shadow-sm">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-base font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-4">
            <Link href="/shipments/new" className="block">
              <Button className="h-12 w-full justify-start border border-border bg-secondary text-foreground hover:bg-secondary/80">
                <Truck className="mr-3 h-4 w-4 text-primary" /> Create Delivery Request
              </Button>
            </Link>
            <Link href="/invoices" className="block">
              <Button variant="outline" className="h-12 w-full justify-start border border-border bg-secondary text-foreground hover:bg-secondary/80">
                <FileText className="mr-3 h-4 w-4 text-muted-foreground" /> Review Invoices
              </Button>
            </Link>
            <Link href="/addresses" className="block">
              <Button variant="outline" className="h-12 w-full justify-start border border-border bg-secondary text-foreground hover:bg-secondary/80">
                <MapPin className="mr-3 h-4 w-4 text-muted-foreground" /> Manage Saved Addresses
              </Button>
            </Link>
            <Link href="/tickets/new" className="mt-4 block">
              <Button variant="ghost" className="h-12 w-full justify-start text-muted-foreground hover:text-foreground">
                <LifeBuoy className="mr-3 h-4 w-4" /> Report an Issue
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
