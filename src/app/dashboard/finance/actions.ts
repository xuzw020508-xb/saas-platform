"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function createPayment(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 if(!["owner","admin","finance"].includes(m.role))throw new Error("当前角色无权登记收款。");
 const orderId=String(formData.get("order_id")||"");const amount=Number(formData.get("amount"));const fee=Number(formData.get("fee_amount")||0);const transactionType=String(formData.get("transaction_type")||"payment");const method=String(formData.get("payment_method")||"manual");const status=String(formData.get("transaction_status")||"pending");const currency=String(formData.get("currency")||"USD").trim().toUpperCase();const customMethod=String(formData.get("payment_method_custom")||"").trim();if(method==="custom"&&!customMethod)throw new Error("请填写其他收款方式。");
 if(!["payment","refund","chargeback"].includes(transactionType))throw new Error("交易类型无效。");if(!["manual","cash","bank_transfer","card","paypal","stripe","custom"].includes(method))throw new Error("收款方式无效。");if(!Number.isFinite(amount)||amount<=0||!Number.isFinite(fee)||fee<0||!/^[A-Z]{3}$/.test(currency))throw new Error("金额必须大于 0，手续费不能小于 0。");
 if(!["pending","settled"].includes(status))throw new Error("交易状态无效。");
 const {data:order}=await supabase.from("orders").select("id,order_currency").eq("id",orderId).eq("organization_id",m.organization_id).maybeSingle();if(!order)throw new Error("订单不存在或不属于当前组织。");if(currency!==String(order.order_currency||"").trim().toUpperCase())throw new Error("交易币种必须与订单币种一致。");
 const {error}=await supabase.from("payment_transactions").insert({organization_id:m.organization_id,order_id:orderId,transaction_type:transactionType,payment_method:method,payment_method_custom:method==="custom"?customMethod:null,amount,fee_amount:fee,currency,transaction_status:status,paid_at:status==="settled"?new Date().toISOString():null,created_by:user.id});
 if(error)throw new Error("登记收款失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"payment.recorded",table_name:"payment_transactions",details:{order_id:orderId,transaction_type:transactionType,amount,currency,status}});
 revalidatePath("/dashboard");revalidatePath("/dashboard/finance");redirect("/dashboard/finance");
}