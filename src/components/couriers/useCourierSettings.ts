import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { isCourier, isStage, type Courier, type Setup, type SetupStage } from "@/lib/couriers";

const defaultKey = (businessId?: string) => ["default-courier", businessId] as const;

export function useDefaultCourier(businessId?: string) {
  return useQuery({
    queryKey: defaultKey(businessId),
    enabled: !!businessId,
    retry: false,
    queryFn: async ({ signal }) => {
      if (!businessId) return null;
      const { data, error } = await supabase
        .from("courier_preferences")
        .select("default_courier")
        .eq("business_id", businessId)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      return data?.default_courier && isCourier(data.default_courier) ? data.default_courier : null;
    },
  });
}

export function useSaveDefault(businessId: string) {
  const client = useQueryClient();
  const queryKey = defaultKey(businessId);
  return useMutation({
    mutationFn: async (courier: Courier | null) => {
      const { data, error } = await supabase
        .from("courier_preferences")
        .upsert({ business_id: businessId, default_courier: courier })
        .select("default_courier")
        .single();
      if (error) throw error;
      if (data.default_courier !== courier) throw new Error("Courier preference was not saved");
      return courier;
    },
    onSuccess: async (value) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, value);
    },
  });
}

export function useCourierSetup(businessId: string, provider: Setup["provider"]) {
  const client = useQueryClient();
  const queryKey = ["courier-setup", businessId, provider] as const;
  const status = useQuery({
    queryKey,
    retry: false,
    queryFn: async ({ signal }): Promise<SetupStage> => {
      const { data, error } = await supabase
        .from("courier_setups")
        .select("stage")
        .eq("business_id", businessId)
        .eq("provider", provider)
        .abortSignal(signal)
        .maybeSingle();
      if (error) throw error;
      if (!data) return "not_started";
      if (!isStage(data.stage)) throw new Error("Unknown setup stage");
      return data.stage;
    },
  });

  const save = useMutation({
    mutationFn: async (stage: SetupStage) => {
      const { data, error } = await supabase
        .from("courier_setups")
        .upsert({ business_id: businessId, provider, stage })
        .select("stage")
        .single();
      if (error) throw error;
      if (data.stage !== stage) throw new Error("Setup progress was not saved");
      return stage;
    },
    onSuccess: async (stage) => {
      await client.cancelQueries({ queryKey });
      client.setQueryData(queryKey, stage);
    },
  });
  return { status, save };
}
