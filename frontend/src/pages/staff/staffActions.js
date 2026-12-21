import { staffService } from "../../services/portalServices";

export default function StaffActionHandler(reloadFn, setSelected) {
  return async (action, complaintId, payload) => {
    let res;
    if (action === "accept") res = await staffService.accept(complaintId, payload);
    else if (action === "reject") res = await staffService.reject(complaintId, payload);
    else if (action === "remark") res = await staffService.addRemark(complaintId, payload);
    else if (action === "resolve") res = await staffService.resolve(complaintId, payload);
    else if (action === "escalate") {
      res = await staffService.updateStatus(complaintId, { ...payload, status: "ESCALATED" });
    }
    if (res?.complaint) setSelected(res.complaint);
    if (reloadFn) reloadFn();
  };
}
