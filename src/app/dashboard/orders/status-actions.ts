"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const statuses=["pending","paid","partially_paid","fulfilled","cancelled","refunded"];
export async function updateOrderStatus(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:member}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!member)redirect("/dashboard");
 if(!["owner","admin","sales_manager"].includes(member.role))throw new Error("当前角色无权修改订单状态。");
 const orderId=String(formData.get("order_id")||"");const next=String(formData.get("order_status")||"");if(!statuses.includes(next))throw new Error("无效的订单状态。");
 const {data:order}=await supabase.from("orders").select("id,order_status,order_number").eq("id",orderId).eq("organization_id",member.organization_id).maybeSingle();if(!order)throw new Error("订单不存在或不属于当前组织。");
 const {error}=await supabase.from("orders").update({order_status:next}).eq("id",orderId).eq("organization_id",member.organization_id);if(error)throw new Error("更新订单状态失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:member.organization_id,actor_user_id:user.id,action:"order.status_updated",table_name:"orders",record_id:orderId,details:{order_number:order.order_number,previous_status:order.order_status,new_status:next}});
 revalidatePath("/dashboard");revalidatePath("/dashboard/orders");revalidatePath("/dashboard/team");redirect("/dashboard/orders");
}