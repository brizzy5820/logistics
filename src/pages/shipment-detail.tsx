import { useParams, Link } from "wouter";
import { useGetShipment, useGetShipmentTracking, useCancelShipment, getGetShipmentQueryKey, getListShipmentsQueryKey, useListInvoices } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Calendar, CheckCircle2, Clock, CreditCard, Map, MapPin, Package, ReceiptText, ShieldCheck, Truck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

export default function ShipmentDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: shipment, isLoading: isLoadingShipment } = useGetShipment(id, {
    query: { enabled: !!id, queryKey: getGetShipmentQueryKey(id) },
  });

  const { data: tracking, isLoading: isLoadingTracking } = useGetShipmentTracking(id, {
    query: { enabled: !!id, queryKey: [`/api/shipments/${id}/tracking`] },
  });
  const { data: invoices = [] } = useListInvoices({ customerId: user?.id });

  const cancelMutation = useCancelShipment({
    mutation: {
      onSuccess: (data) => {
        toast({ title: "Shipment cancelled", description: "The delivery request has been cancelled." });
        queryClient.setQueryData(getGetShipmentQueryKey(id), data);
        queryClient.invalidateQueries({ queryKey: getListShipmentsQueryKey() });
      },
      onError: () => {
        toast({ title: "Failed to cancel", description: "Could not cancel this shipment.", variant: "destructive" });
      },
    },
  });

  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this shipment? This action cannot be undone.")) {
      cancelMutation.mutate({ id });
    }
  };

  if (isLoadingShipment) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 bg-secondary" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Skeleton className="h-[400px] bg-secondary lg:col-span-2" />
          <Skeleton className="col-span-1 h-[400px] bg-secondary" />
        </div>
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold">Shipment not found</h2>
        <Link href="/shipments">
          <Button variant="link" className="mt-4">
            Back to shipments
          </Button>
        </Link>
      </div>
    );
  }

  const relatedInvoice = invoices.find((invoice) => invoice.shipmentId === shipment.id);
  const orderSteps = [
    {
      label: "Request submitted",
      complete: true,
      detail: `Created ${format(new Date(shipment.createdAt), "MMM d, yyyy")}`,
    },
    {
      label: "Payment confirmed",
      complete: relatedInvoice?.status === "paid",
      detail: relatedInvoice?.status === "paid" ? `Receipt ${relatedInvoice.receiptNumber ?? relatedInvoice.paymentReference ?? "issued"}` : "Awaiting invoice payment",
    },
    {
      label: "Pickup scheduled",
      complete: Boolean(shipment.scheduledPickup) || shipment.status !== "pending",
      detail: shipment.scheduledPickup ? format(new Date(shipment.scheduledPickup), "MMM d, yyyy") : "Will appear after booking",
    },
    {
      label: "In transit",
      complete: shipment.status === "in_transit" || shipment.status === "delivered",
      detail: shipment.status === "in_transit" || shipment.status === "delivered" ? "Shipment is moving through the network" : "Dispatch pending",
    },
    {
      label: "Delivered",
      complete: shipment.status === "delivered",
      detail: shipment.status === "delivered" ? "Recipient completed handoff" : "Final delivery pending",
    },
  ];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge className="border-yellow-500/20 bg-yellow-500/10 text-yellow-500">Pending</Badge>;
      case "in_transit":
        return <Badge className="border-primary/20 bg-primary/10 text-primary">In Transit</Badge>;
      case "delivered":
        return <Badge className="border-emerald-500/20 bg-emerald-500/10 text-emerald-500">Delivered</Badge>;
      case "cancelled":
        return <Badge className="border-destructive/20 bg-destructive/10 text-destructive">Cancelled</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="animate-in space-y-6 fade-in duration-300">
      <div className="overflow-hidden rounded-[2rem] border border-border/70 bg-card/95 shadow-[0_24px_60px_-40px_rgba(15,23,42,0.28)]">
        <div className="flex flex-col justify-between gap-5 border-b border-border/60 bg-[linear-gradient(135deg,rgba(37,99,235,0.12),rgba(125,211,252,0.16))] px-5 py-5 sm:px-6 lg:flex-row lg:items-start">
          <div className="flex items-start gap-4">
          <Link href="/shipments">
            <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full border border-border bg-card hover:bg-secondary/80">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-primary">Shipment detail</p>
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <h1 className="font-mono text-2xl font-display font-bold tracking-tight text-foreground sm:text-3xl">{shipment.trackingNumber}</h1>
              {getStatusBadge(shipment.status)}
            </div>
            <p className="mt-2 text-sm text-muted-foreground">Created {format(new Date(shipment.createdAt), "MMM d, yyyy 'at' h:mm a")}</p>
          </div>
        </div>

        {shipment.status === "pending" && (
          <Button variant="destructive" onClick={handleCancel} disabled={cancelMutation.isPending} className="w-full sm:w-auto">
            Cancel Shipment
          </Button>
        )}
        </div>

        <div className="grid grid-cols-2 gap-3 px-5 py-5 sm:grid-cols-4 sm:px-6">
          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Service</p>
            <p className="mt-2 text-sm font-semibold capitalize text-foreground">{shipment.deliverySpeed}</p>
          </div>
          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Weight</p>
            <p className="mt-2 text-sm font-semibold text-foreground">{shipment.weightKg} kg</p>
          </div>
          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Estimated delivery</p>
            <p className="mt-2 text-sm font-semibold text-foreground">{format(new Date(shipment.estimatedDelivery), "MMM d, yyyy")}</p>
          </div>
          <div className="rounded-2xl border border-border bg-background/80 p-4">
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Amount</p>
            <p className="mt-2 text-sm font-semibold text-foreground">${shipment.price.toFixed(2)}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Truck className="h-5 w-5 text-primary" /> Order Workflow
              </CardTitle>
              <CardDescription>Everything needed to move this logistics order from booking to delivery.</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
                {orderSteps.map((step, index) => (
                  <div key={step.label} className="rounded-3xl border border-border bg-secondary/25 p-4">
                    <div className="flex items-center gap-3">
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${step.complete ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>
                        {step.complete ? <CheckCircle2 className="h-4 w-4" /> : <span className="text-xs font-semibold">{index + 1}</span>}
                      </div>
                      <p className="font-medium">{step.label}</p>
                    </div>
                    <p className="mt-3 text-sm text-muted-foreground">{step.detail}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="overflow-hidden border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border/50 pb-4">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Map className="h-5 w-5 text-muted-foreground" /> Route Details
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="relative overflow-hidden rounded-[1.75rem] border border-border/70 bg-secondary/20 p-4 sm:p-5">
                <div className="absolute bottom-6 left-[11px] top-6 w-0.5 bg-border"></div>

                <div className="relative flex gap-4">
                  <div className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-primary bg-secondary">
                    <div className="h-2 w-2 rounded-full bg-primary"></div>
                  </div>
                  <div className="pb-8">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Pickup Address</p>
                    <p className="text-lg font-medium leading-snug text-foreground">{shipment.pickupAddress}</p>
                    {shipment.scheduledPickup && (
                      <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Calendar className="h-3.5 w-3.5" /> Scheduled for {format(new Date(shipment.scheduledPickup), "MMM d, yyyy")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="relative flex gap-4">
                  <div className="z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 bg-secondary">
                    <MapPin className="h-3 w-3 text-emerald-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Destination Address</p>
                    <p className="text-lg font-medium leading-snug text-foreground">{shipment.destinationAddress}</p>
                    <div className="mt-3 rounded-2xl border border-border bg-background/85 p-4">
                      <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Recipient</p>
                      <p className="text-sm font-medium">{shipment.recipientName || "Not specified"}</p>
                      {shipment.recipientPhone && <p className="text-sm text-muted-foreground">{shipment.recipientPhone}</p>}
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="overflow-hidden border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Package className="h-4 w-4 text-muted-foreground" /> Package Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Type</p>
                    <p className="font-medium capitalize">{shipment.packageType}</p>
                  </div>
                  <div>
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Weight</p>
                    <p className="font-medium">{shipment.weightKg} kg</p>
                  </div>
                  <div className="col-span-2">
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Dimensions</p>
                    <p className="font-medium">{shipment.dimensionsCm || "Not provided"}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="mb-1 text-xs uppercase tracking-wider text-muted-foreground">Notes</p>
                    <p className="text-sm">{shipment.notes || "No special instructions."}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="overflow-hidden border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border/50 pb-4">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CreditCard className="h-4 w-4 text-muted-foreground" /> Billing & Service
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4 p-5">
                <div className="flex items-center justify-between border-b border-border/30 py-2">
                  <span className="text-sm text-muted-foreground">Service Level</span>
                  <Badge variant="outline" className="capitalize bg-secondary">
                    {shipment.deliverySpeed}
                  </Badge>
                </div>
                <div className="flex items-center justify-between border-b border-border/30 py-2">
                  <span className="text-sm text-muted-foreground">Est. Delivery</span>
                  <span className="text-sm font-medium">{format(new Date(shipment.estimatedDelivery), "MMM d, yyyy")}</span>
                </div>
                <div className="flex items-center justify-between py-2">
                  <span className="text-sm text-muted-foreground">Total Cost</span>
                  <span className="text-lg font-bold text-foreground">${shipment.price.toFixed(2)}</span>
                </div>
                {relatedInvoice && (
                  <div className="rounded-2xl border border-border bg-secondary/35 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm font-medium">{relatedInvoice.invoiceNumber}</p>
                        <p className="text-xs text-muted-foreground">
                          {relatedInvoice.status === "paid" ? "Receipt attached to invoice" : "Payment still required to complete booking"}
                        </p>
                      </div>
                      <Badge variant="outline" className={relatedInvoice.status === "paid" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600" : "border-amber-500/20 bg-amber-500/10 text-amber-600"}>
                        {relatedInvoice.status}
                      </Badge>
                    </div>
                    <Link href={`/invoices/${relatedInvoice.id}`} className="mt-3 block">
                      <Button variant="outline" className="w-full rounded-xl border-border bg-card">
                        {relatedInvoice.status === "paid" ? "View Invoice & Receipt" : "Open Invoice & Pay"}
                      </Button>
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-1">
          {relatedInvoice && (
            <Card className="overflow-hidden border-border bg-card shadow-sm">
              <CardHeader className="border-b border-border/50 bg-secondary/30 pb-4">
                <CardTitle className="text-lg">Payment Snapshot</CardTitle>
                <CardDescription>Current billing state for this order.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 p-6">
                <div className={`rounded-2xl border p-4 ${relatedInvoice.status === "paid" ? "border-emerald-500/20 bg-emerald-500/10" : "border-primary/15 bg-primary/8"}`}>
                  <div className="flex items-start gap-3">
                    {relatedInvoice.status === "paid" ? <ReceiptText className="mt-0.5 h-5 w-5 text-emerald-600" /> : <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />}
                    <div>
                      <p className={`font-medium ${relatedInvoice.status === "paid" ? "text-emerald-700" : "text-primary"}`}>
                        {relatedInvoice.status === "paid" ? "Receipt issued" : "Paystack payment pending"}
                      </p>
                      <p className={`text-sm ${relatedInvoice.status === "paid" ? "text-emerald-700/80" : "text-muted-foreground"}`}>
                        {relatedInvoice.status === "paid"
                          ? `Receipt ${relatedInvoice.receiptNumber ?? relatedInvoice.paymentReference ?? ""} was sent to ${relatedInvoice.receiptEmail ?? user?.email ?? "your billing email"}.`
                          : "Complete the test payment to attach the receipt to this invoice and confirm the order financially."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between rounded-2xl border border-border bg-secondary/25 px-4 py-3">
                    <span className="text-muted-foreground">Amount</span>
                    <span className="font-medium">${relatedInvoice.amount.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl border border-border bg-secondary/25 px-4 py-3">
                    <span className="text-muted-foreground">Invoice</span>
                    <span className="font-medium">{relatedInvoice.invoiceNumber}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <Card className="h-full overflow-hidden border-border bg-card shadow-sm">
            <CardHeader className="border-b border-border/50 bg-secondary/30 pb-4">
              <CardTitle className="text-lg">Tracking Timeline</CardTitle>
              <CardDescription>Real-time location updates</CardDescription>
            </CardHeader>
            <CardContent className="p-6">
              {isLoadingTracking ? (
                <div className="space-y-6">
                  <Skeleton className="h-12 w-full bg-secondary" />
                  <Skeleton className="h-12 w-full bg-secondary" />
                  <Skeleton className="h-12 w-full bg-secondary" />
                </div>
              ) : !tracking || tracking.length === 0 ? (
                <div className="rounded-lg border border-dashed border-border py-8 text-center text-muted-foreground">
                  <Clock className="mx-auto mb-2 h-8 w-8 opacity-50" />
                  <p className="text-sm">No tracking events yet.</p>
                  <p className="mt-1 text-xs">Check back later.</p>
                </div>
              ) : (
                <div className="relative ml-3 space-y-6 border-l border-border pb-4">
                  {tracking.map((event, index) => {
                    const isLatest = index === 0;
                    return (
                      <div key={event.id} className="relative pl-6">
                        <div
                          className={`absolute -left-[9px] top-1 flex h-4 w-4 items-center justify-center rounded-full border-2 border-background ${
                            isLatest ? "bg-primary" : "bg-muted-foreground"
                          }`}
                        >
                          {isLatest && <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />}
                        </div>
                        <div className="flex flex-col gap-1">
                          <p className={`text-sm font-medium ${isLatest ? "text-foreground" : "text-muted-foreground"}`}>
                            {event.status.replace(/_/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}
                          </p>
                          <p className={`text-sm ${isLatest ? "text-muted-foreground" : "text-muted-foreground/70"}`}>{event.description}</p>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="text-xs font-medium text-primary">{event.location}</span>
                            <span className="text-xs text-muted-foreground/50">&middot;</span>
                            <span className="text-xs text-muted-foreground/70">{format(new Date(event.timestamp), "MMM d, h:mm a")}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
