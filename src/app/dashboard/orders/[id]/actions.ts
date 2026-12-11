"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function addOrderCost(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 if(!["owner","admin","finance"].includes(m.role))throw new Error("当前角色无权登记订单成本。");
 const orderId=String(formData.get("order_id")||"");const amount=Number(formData.get("amount"));const type=String(formData.get("cost_type")||"").trim();const currency=String(formData.get("currency")||"USD").trim().toUpperCase();
 if(!["cogs","shipping","packaging","advertising","tax","other"].includes(type)||!Number.isFinite(amount)||amount<=0||!/^[A-Z]{3}$/.test(currency))throw new Error("请检查成本类别、金额和币种。");
 const {data:o}=await supabase.from("orders").select("id,order_number").eq("id",orderId).eq("organization_id",m.organization_id).maybeSingle();if(!o)throw new Error("订单不存在或不属于当前组织。");
 const {error}=await supabase.from("order_costs").insert({organization_id:m.organization_id,order_id:orderId,cost_type:type,amount,currency,description:String(formData.get("description")||"").trim()||null,created_by:user.id});
 if(error)throw new Error("保存成本失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"order.cost_created",table_name:"order_costs",record_id:orderId,details:{order_number:o.order_number,cost_type:type,amount,currency}});
 revalidatePath("/dashboard/orders");revalidatePath("/dashboard/finance");revalidatePath("/dashboard/orders/"+orderId);redirect("/dashboard/orders/"+orderId);
}