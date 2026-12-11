"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const statuses=["lead","contacted","qualified","customer","inactive","lost"];
export async function updateCustomerStatus(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 if(!["owner","admin","sales_manager","sales"].includes(m.role))throw new Error("当前角色无权修改客户状态。");
 const id=String(formData.get("customer_id")||"");const status=String(formData.get("customer_status")||"");if(!statuses.includes(status))throw new Error("无效的客户状态。");
 const {data:before}=await supabase.from("customers").select("id,customer_status,display_name").eq("id",id).eq("organization_id",m.organization_id).maybeSingle();if(!before)throw new Error("客户不存在或不属于当前组织。");
 const {error}=await supabase.from("customers").update({customer_status:status}).eq("id",id).eq("organization_id",m.organization_id);if(error)throw new Error("更新客户状态失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"customer.status_updated",table_name:"customers",record_id:id,details:{customer_name:before.display_name,previous_status:before.customer_status,new_status:status}});
 revalidatePath("/dashboard/customers");revalidatePath("/dashboard/customers/"+id);redirect("/dashboard/customers/"+id);
}