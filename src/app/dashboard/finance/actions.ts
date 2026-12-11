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
 const {data:transactionId,error}=await supabase.rpc("record_payment_transaction",{p_organization_id:m.organization_id,p_order_id:orderId,p_transaction_type:transactionType,p_payment_method:method,p_payment_method_custom:customMethod||null,p_amount:amount,p_fee_amount:fee,p_currency:currency,p_transaction_status:status});
 if(error||!transactionId)throw new Error("登记交易失败："+(error?.message||"未知错误"));
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"payment.recorded",table_name:"payment_transactions",record_id:transactionId,details:{order_id:orderId,transaction_id:transactionId,transaction_type:transactionType,amount,currency,status}});
 revalidatePath("/dashboard");revalidatePath("/dashboard/finance");redirect("/dashboard/finance");
}