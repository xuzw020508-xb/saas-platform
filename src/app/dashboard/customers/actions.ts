"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function createCustomer(formData: FormData) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members").select("organization_id,role").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
  if (!membership) redirect("/dashboard");
  const display_name = String(formData.get("display_name") || "").trim();
  if (!display_name) throw new Error("客户名称不能为空");
  const { error } = await supabase.from("customers").insert({
    organization_id: membership.organization_id,
    customer_code: "CUS-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    display_name,
    email: String(formData.get("email") || "").trim() || null,
    phone: String(formData.get("phone") || "").trim() || null,
    country_region: String(formData.get("country_region") || "").trim() || null,
    first_source: String(formData.get("first_source") || "").trim() || null,
    customer_status: "lead",
    assigned_to: membership.role === "sales" ? user.id : null,
    created_by: user.id
  });
  if (error) throw new Error("保存客户失败：" + error.message);
  await supabase.from("audit_logs").insert({organization_id:membership.organization_id,actor_user_id:user.id,action:"customer.created",table_name:"customers",details:{display_name}});
  revalidatePath("/dashboard");
  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers");
}