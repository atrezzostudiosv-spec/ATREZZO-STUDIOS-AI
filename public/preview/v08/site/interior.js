import {mount as nav} from "../../v07/components/navegacion/ATZ-NAV-001.js";
import {mount as cta} from "../../v07/components/microinteractions/ATZ-MIC-003.js";
import {mount as blur} from "../../v07/components/typography/ATZ-MOT-008.js";
const instances=[];
for(const [id,mount] of [["ATZ-NAV-001",nav],["ATZ-MIC-003",cta],["ATZ-MOT-008",blur]]){
 for(const node of document.querySelectorAll('[data-atz-id="'+id+'"]'))instances.push(mount(node));
}
const form=document.getElementById("project-form");
if(form){
 const interest=new URLSearchParams(location.search).get("interest");
 if(["express","custom","undecided"].includes(interest))form.elements.interest.value=interest;
 form.addEventListener("submit",event=>event.preventDefault());
}
addEventListener("pagehide",e=>{if(!e.persisted)for(const instance of instances)instance?.destroy?.()});
