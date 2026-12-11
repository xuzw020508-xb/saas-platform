"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const currencies=["USD","EUR","GBP","CAD","AUD","CNY","JPY","HKD","SGD"];
export async function updateOrganization(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();
 if(!m||m.role!=="owner")throw new Error("只有企业所有者可以修改企业设置。");
 const name=String(formData.get("name")||"").trim();const currency=String(formData.get("base_currency")||"").trim().toUpperCase();
 if(name.length<2||name.length>100)throw new Error("企业名称长度需为 2 到 100 个字符。");
 if(!currencies.includes(currency))throw new Error("暂不支持该基础币种。");
 const {data:before}=await supabase.from("organizations").select("name,base_currency").eq("id",m.organization_id).maybeSingle();
 const {error}=await supabase.from("organizations").update({name,base_currency:currency}).eq("id",m.organization_id);
 if(error)throw new Error("保存企业设置失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:m.organization_id,actor_user_id:user.id,action:"organization.settings_updated",table_name:"organizations",record_id:m.organization_id,details:{previous_name:before?.name,new_name:name,previous_currency:before?.base_currency,new_currency:currency}});
 revalidatePath("/dashboard");revalidatePath("/dashboard/settings");revalidatePath("/dashboard/finance");redirect("/dashboard/settings");
}