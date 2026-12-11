"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function createOrder(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 const customerId=String(formData.get("customer_id")||"");const amount=Number(formData.get("gross_amount"));const discount=Number(formData.get("discount_amount")||0);const currency=String(formData.get("order_currency")||"USD").trim().toUpperCase();
 if(!customerId||!Number.isFinite(amount)||amount<0||!Number.isFinite(discount)||discount<0||discount>amount)throw new Error("请检查客户、订单金额和折扣金额。");
 const {data:customer}=await supabase.from("customers").select("id").eq("id",customerId).eq("organization_id",m.organization_id).maybeSingle();if(!customer)throw new Error("客户不存在或不属于当前组织。");
 const orderNumber="ORD-"+new Date().toISOString().slice(0,10).replaceAll("-","")+"-"+crypto.randomUUID().slice(0,6).toUpperCase();
 const {error}=await supabase.from("orders").insert({organization_id:m.organization_id,order_number:orderNumber,customer_id:customerId,gross_amount:amount,discount_amount:discount,order_currency:currency,order_status:"pending",notes:String(formData.get("notes")||"").trim()||null,created_by:user.id,sales_owner:user.id});
 if(error)throw new Error("创建订单失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"order.created",table_name:"orders",record_id:orderNumber,details:{order_number:orderNumber,amount,currency}});
 revalidatePath("/dashboard");revalidatePath("/dashboard/orders");redirect("/dashboard/orders");
}