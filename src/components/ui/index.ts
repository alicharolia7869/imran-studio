/**
 * UI Component Barrel Export
 * Imran Studio Premium Design System
 */

// Base components
export { Button, buttonVariants } from "./button";
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "./card";
export { Badge, badgeVariants } from "./badge";
export { Input } from "./input";
export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectLabel, SelectItem } from "./select";
export { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption } from "./table";
export { Dialog, DialogTrigger, DialogContent, DialogDescription, DialogHeader, DialogFooter, DialogTitle, DialogClose } from "./dialog";
export { FormField, Label } from "./form";
export { Tabs, TabsList, TabsTrigger, TabsContent } from "./tabs";

// Layout & navigation
export { Sidebar } from "@/components/layout/sidebar";
export { Header } from "@/components/layout/header";
export { DashboardShell } from "@/components/layout/dashboard-shell";
export { Breadcrumb } from "./breadcrumb";

// Feedback & states
export { ToastProvider, useToast } from "./sonner";
export { EmptyState } from "./empty-state";
export { Skeleton, Spinner, LoadingOverlay } from "./loading";

// Forms & inputs
export { DatePicker } from "./date-picker";
export { SearchBar } from "./search-bar";
export { Switch } from "./switch";

// Data display
export { Avatar } from "./avatar";
export { Separator } from "./separator";
export { ScrollArea } from "./scroll-area";

// Actions
export { ActionMenu } from "./action-menu";
export { ConfirmationDialog, DeleteConfirmation } from "./confirmation-dialog";

// Payments
export { PaymentFormDialog } from "@/components/payments/payment-form-dialog";
export { PaymentReceipt } from "@/components/payments/payment-receipt";

// Dashboard
export { StatCard } from "@/components/dashboard/stat-card";
