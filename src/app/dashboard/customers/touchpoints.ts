"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
export async function createTouchpoint(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 if(!["owner","admin","sales_manager","sales"].includes(m.role))throw new Error("当前角色无权新增客户跟进。");
 const customerId=String(formData.get("customer_id")||"");const summary=String(formData.get("summary")||"").trim();if(!summary)throw new Error("请填写跟进内容。");
 const {data:c}=await supabase.from("customers").select("id").eq("id",customerId).eq("organization_id",m.organization_id).maybeSingle();if(!c)throw new Error("客户不存在或不属于当前组织。");
 const next=String(formData.get("next_follow_up_at")||"");
 const {error}=await supabase.from("customer_touchpoints").insert({organization_id:m.organization_id,customer_id:customerId,channel:String(formData.get("channel")||"other"),touch_type:"follow_up",summary,next_follow_up_at:next?new Date(next).toISOString():null,created_by:user.id});
 if(error)throw new Error("保存跟进失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"customer.follow_up_created",table_name:"customer_touchpoints",record_id:customerId,details:{channel:String(formData.get("channel")||"other")}});revalidatePath("/dashboard/customers");redirect("/dashboard/customers");
}