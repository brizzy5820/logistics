import { useMemo, useState } from "react";
import { useParams, Link } from "wouter";
import {
  getGetDashboardSummaryQueryKey,
  getGetInvoiceQueryKey,
  getGetShipmentQueryKey,
  getListInvoicesQueryKey,
  getListShipmentsQueryKey,
  useGetInvoice,
  usePayInvoice,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, CheckCircle2, Clock, CreditCard, Download, ExternalLink, FileText, Printer, ReceiptText, ShieldCheck, WalletCards } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/lib/auth";

export default function InvoiceDetail() {
  const params = useParams();
  const id = parseInt(params.id || "0", 10);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [payerName, setPayerName] = useState(user?.name ?? "");
  const [receiptEmail, setReceiptEmail] = useState(user?.email ?? "");
  const [paymentChannel, setPaymentChannel] = useState<"card" | "bank_transfer">("card");

  const { data: invoice, isLoading } = useGetInvoice(id, {
    query: { enabled: !!id, queryKey: getGetInvoiceQueryKey(id) },
  });

  const payInvoiceMutation = usePayInvoice({
    mutation: {
      onSuccess: (paidInvoice) => {
        toast({
          title: "Payment successful",
          description: `Receipt ${paidInvoice.receiptNumber} has been issued and sent to ${paidInvoice.receiptEmail}.`,
        });
        queryClient.invalidateQueries({ queryKey: getGetInvoiceQueryKey(id) });
        queryClient.invalidateQueries({ queryKey: getListInvoicesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetShipmentQueryKey(paidInvoice.shipmentId) });
        queryClient.invalidateQueries({ queryKey: getListShipmentsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: () => {
        toast({
          title: "Payment failed",
          description: "The test Paystack payment could not be completed.",
          variant: "destructive",
        });
      },
    },
  });

  const trackingFromQuery = useMemo(() => {
    if (typeof window === "undefined") return "";
    return new URLSearchParams(window.location.search).get("tracking") ?? "";
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-48 bg-secondary" />
        <Skeleton className="mx-auto h-[700px] w-full max-w-5xl rounded-3xl bg-secondary" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="p-12 text-center">
        <h2 className="text-2xl font-bold">Invoice not found</h2>
        <Link href="/invoices">
          <Button variant="link" className="mt-4">
            Back to invoices
          </Button>
        </Link>
      </div>
    );
  }

  const createdAt = new Date(invoice.createdAt);
  const dueDate = new Date(createdAt);
  dueDate.setDate(dueDate.getDate() + 14);

  const handlePayNow = () => {
    if (!payerName.trim() || !receiptEmail.trim()) {
      toast({
        title: "Missing payment details",
        description: "Please provide the payer name and receipt email.",
        variant: "destructive",
      });
      return;
    }

    payInvoiceMutation.mutate({
      id,
      data: {
        payerName: payerName.trim(),
        receiptEmail: receiptEmail.trim(),
        paymentChannel,
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <Link href="/invoices">
            <Button variant="ghost" size="icon" className="mt-1 h-10 w-10 rounded-full border border-border bg-card">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Invoice & Payment</p>
            <h1 className="mt-1 text-3xl font-display font-bold tracking-tight text-foreground">{invoice.invoiceNumber}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Shipment tracking ID: <span className="font-semibold text-foreground">{trackingFromQuery || invoice.trackingNumber}</span>
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" className="rounded-xl border-border">
            <Printer className="mr-2 h-4 w-4" /> Print
          </Button>
          <Button className="rounded-xl bg-primary text-primary-foreground">
            <Download className="mr-2 h-4 w-4" /> Download PDF
          </Button>
        </div>
      </div>

      {trackingFromQuery && (
        <div className="rounded-3xl border border-primary/15 bg-[linear-gradient(135deg,rgba(37,99,235,0.14),rgba(125,211,252,0.18))] p-5 shadow-[0_24px_55px_-35px_rgba(37,99,235,0.55)]">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-semibold text-primary">Shipment request created successfully</p>
              <p className="mt-1 text-sm text-foreground">Your new tracking ID is <span className="font-mono font-semibold">{trackingFromQuery}</span>. Complete payment below to finalize the order workflow.</p>
            </div>
            <Link href={`/shipments/${invoice.shipmentId}`}>
              <Button variant="outline" className="rounded-xl border-primary/20 bg-card/90">
                View Shipment
              </Button>
            </Link>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card className="overflow-hidden border-border bg-card shadow-[0_24px_60px_-40px_rgba(15,23,42,0.22)]">
          <CardHeader className="border-b border-border/60 pb-6">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-[0_18px_40px_-24px_rgba(37,99,235,0.85)]">
                  <FileText size={24} />
                </div>
                <h2 className="font-display text-2xl font-bold uppercase tracking-tight">Workplace Logistics & Courier</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  123 Logistics Way
                  <br />
                  Lagos, Nigeria
                </p>
              </div>
              <div className="space-y-2 rounded-3xl border border-border bg-secondary/35 p-5 text-sm lg:min-w-72">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Invoice #</span>
                  <span className="font-medium">{invoice.invoiceNumber}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Created</span>
                  <span className="font-medium">{format(createdAt, "MMM d, yyyy")}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Due date</span>
                  <span className="font-medium">{format(dueDate, "MMM d, yyyy")}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-muted-foreground">Tracking</span>
                  <Link href={`/shipments/${invoice.shipmentId}`} className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                    {invoice.trackingNumber} <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-8 p-6 sm:p-8">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Billed To</p>
                <p className="font-medium text-foreground">{user?.company ?? "Customer Account"}</p>
                <p className="text-sm text-muted-foreground">{user?.name}</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
              <div className="rounded-3xl border border-border bg-secondary/35 p-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-muted-foreground">Status</p>
                {invoice.status === "paid" ? (
                  <div className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle2 className="h-5 w-5" />
                    <span className="font-medium">Paid</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-amber-600">
                    <Clock className="h-5 w-5" />
                    <span className="font-medium">Pending payment</span>
                  </div>
                )}
              </div>
            </div>

            <div className="overflow-x-auto rounded-3xl border border-border">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-border bg-secondary/45">
                  <tr>
                    <th className="p-4 text-left font-medium text-muted-foreground">Description</th>
                    <th className="p-4 text-right font-medium text-muted-foreground">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  <tr>
                    <td className="p-4">
                      <p className="font-medium text-foreground">Logistics order booking and delivery service</p>
                      <p className="mt-1 text-muted-foreground">Includes request handling, shipment setup, and dispatch workflow activation.</p>
                    </td>
                    <td className="p-4 text-right font-medium">${invoice.amount.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-end">
              <div className="w-full max-w-sm space-y-3 rounded-3xl border border-border bg-secondary/35 p-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span>${invoice.amount.toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Tax</span>
                  <span>$0.00</span>
                </div>
                <div className="flex items-center justify-between border-t border-border pt-3 text-lg font-bold text-foreground">
                  <span>Total</span>
                  <span>${invoice.amount.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2 border-t border-border/60 bg-secondary/25 p-6 text-center text-sm text-muted-foreground">
            <p>Thank you for choosing Workplace Logistics & Courier.</p>
            <p>Billing support: billing@workplacelogistics.com</p>
          </CardFooter>
        </Card>

        <div className="space-y-6 xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden border-border bg-card shadow-[0_24px_60px_-38px_rgba(37,99,235,0.4)]">
            <CardHeader className="border-b border-border/60 bg-[linear-gradient(135deg,rgba(37,99,235,0.16),rgba(125,211,252,0.18))] pb-4">
              <div className="flex items-center gap-2 text-lg font-semibold">
                <WalletCards className="h-5 w-5 text-primary" />
                Payment Section
              </div>
            </CardHeader>
            <CardContent className="space-y-5 p-5 sm:p-6">
              <div className="rounded-2xl border border-primary/15 bg-primary/8 p-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
                  <div>
                    <p className="font-medium">Paystack test mode</p>
                    <p className="text-sm text-muted-foreground">This demo uses a Paystack test-style payment flow and stores the receipt against the invoice.</p>
                  </div>
                </div>
              </div>

              {invoice.status === "pending" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="payer-name">Payer name</Label>
                    <Input id="payer-name" value={payerName} onChange={(event) => setPayerName(event.target.value)} className="h-11 rounded-xl bg-secondary/50" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="receipt-email">Receipt email</Label>
                    <Input id="receipt-email" type="email" value={receiptEmail} onChange={(event) => setReceiptEmail(event.target.value)} className="h-11 rounded-xl bg-secondary/50" />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment channel</Label>
                    <Select value={paymentChannel} onValueChange={(value: "card" | "bank_transfer") => setPaymentChannel(value)}>
                      <SelectTrigger className="h-11 rounded-xl bg-secondary/50">
                        <SelectValue placeholder="Choose a channel" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="rounded-2xl border border-border bg-secondary/35 p-4 text-sm">
                    <p className="font-medium text-foreground">Test checkout details</p>
                    <p className="mt-1 text-muted-foreground">Provider: Paystack Test</p>
                    <p className="text-muted-foreground">Amount: ${invoice.amount.toFixed(2)}</p>
                    <p className="text-muted-foreground">Tracking ID: {invoice.trackingNumber}</p>
                  </div>

                  <Button onClick={handlePayNow} disabled={payInvoiceMutation.isPending} className="h-11 w-full rounded-xl bg-primary text-primary-foreground">
                    <CreditCard className="mr-2 h-4 w-4" />
                    {payInvoiceMutation.isPending ? "Processing payment..." : "Pay Now"}
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/10 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
                      <div>
                        <p className="font-medium text-emerald-700">Payment recorded</p>
                        <p className="text-sm text-emerald-700/85">Receipt sent to {invoice.receiptEmail ?? user?.email}.</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-border bg-secondary/35 p-4 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Receipt #</span>
                      <span className="font-medium">{invoice.receiptNumber}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Reference</span>
                      <span className="font-medium">{invoice.paymentReference}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Provider</span>
                      <span className="font-medium">{invoice.paymentProvider}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Channel</span>
                      <span className="font-medium capitalize">{invoice.paymentChannel?.replace("_", " ")}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-muted-foreground">Paid on</span>
                      <span className="font-medium">{invoice.paidAt ? format(new Date(invoice.paidAt), "MMM d, yyyy h:mm a") : "-"}</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-border bg-card p-4">
                    <div className="flex items-start gap-3">
                      <ReceiptText className="mt-0.5 h-5 w-5 text-primary" />
                      <div>
                        <p className="font-medium">Receipt attached to invoice</p>
                        <p className="text-sm text-muted-foreground">This order is ready for pickup scheduling and the receipt remains linked to this invoice record.</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
