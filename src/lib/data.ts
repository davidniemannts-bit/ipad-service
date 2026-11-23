import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "./app";

export type Product = Tables<"products"> & { signedUrl?: string | null };

export function useCustomers() {
  return useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data, error } = await supabase.from("customers").select("*").order("last_name").order("first_name");
      if (error) throw error;
      return data;
    },
  });
}

export function useProducts() {
  return useQuery({
    queryKey: ["products"],
    queryFn: async (): Promise<Product[]> => {
      const { data, error } = await supabase.from("products").select("*").order("name");
      if (error) throw error;
      const paths = data.map((p) => p.image_url).filter((p): p is string => !!p);
      const urls: Record<string, string> = {};
      if (paths.length) {
        const { data: signed } = await supabase.storage.from("product-images").createSignedUrls(paths, 3600);
        signed?.forEach((s) => {
          if (s.path && s.signedUrl) urls[s.path] = s.signedUrl;
        });
      }
      return data.map((p) => ({ ...p, signedUrl: p.image_url ? urls[p.image_url] ?? null : null }));
    },
  });
}

export type Stats = {
  kpis: {
    customers: number; open_orders: number; done_orders: number; sales_count: number;
    revenue_today: number; revenue_month: number; revenue_total: number;
    deposit_held: number; deposit_open_returns: number;
  };
  daily: Series[]; weekly: Series[]; monthly: Series[]; yearly: Series[];
  top_products: { name: string; quantity: number; revenue: number }[];
  payments: { method: string; count: number; total: number }[];
  sales_summary: { count: number; items: number; avg: number };
  repairs: { by_status: { status: string; count: number }[]; total: number; revenue: number; avg_price: number };
  deposits: { active: number; returned: number; closed: number; held: number; paid_in: number; refunded: number };
};
type Series = { label: string; verkauf: number; reparatur: number };

export function useStats() {
  return useQuery({
    queryKey: ["stats"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_statistics");
      if (error) throw error;
      return data as unknown as Stats;
    },
  });
}
