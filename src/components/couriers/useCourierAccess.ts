import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export const courierAccessKey = ["courier-access"] as const;

export function useCourierAccess(businessId?: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: [...courierAccessKey, user?.id, businessId],
    enabled: !!user && !!businessId,
    retry: false,
    refetchInterval: 15000,
    refetchOnWindowFocus: "always",
    queryFn: async ({ signal }) => {
      const { data, error } = await supabase
        .rpc("courier_access_for", { p_business_id: businessId! })
        .abortSignal(signal);
      if (error) throw error;
      if (data?.length !== 1) throw new Error("Courier access unavailable");
      return data[0];
    },
  });
}
