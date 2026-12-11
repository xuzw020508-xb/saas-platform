"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
const allowedRoles=["admin","sales_manager","sales","finance","marketing","analyst"];
export async function updateMemberRole(formData:FormData){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:actor}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();
 if(!actor||actor.role!=="owner")throw new Error("只有企业所有者可以调整成员角色。");
 const memberId=String(formData.get("member_id")||"");const role=String(formData.get("role")||"");
 if(!allowedRoles.includes(role))throw new Error("不支持的成员角色。");
 const {data:target}=await supabase.from("organization_members").select("id,user_id,role").eq("id",memberId).eq("organization_id",actor.organization_id).maybeSingle();
 if(!target)throw new Error("成员不存在或不属于当前组织。");
 if(target.user_id===user.id)throw new Error("不能通过此页面修改自己的所有者角色。");
 if(target.role==="owner")throw new Error("不能在此处更改企业所有者。");
 const {error}=await supabase.from("organization_members").update({role}).eq("id",memberId).eq("organization_id",actor.organization_id);
 if(error)throw new Error("更新成员角色失败："+error.message);
 await supabase.from("audit_logs").insert({organization_id:actor.organization_id,actor_user_id:user.id,action:"member.role_updated",table_name:"organization_members",record_id:memberId,details:{previous_role:target.role,new_role:role}});
 revalidatePath("/dashboard/team");redirect("/dashboard/team");
}