// Define main function (script entry)

function main(config, profileName) {
  if (!config || typeof config !== "object") return config;
  if (!config.dns || typeof config.dns !== "object") config.dns = {};
  var dns = config.dns;
  var policy = dns["nameserver-policy"] && typeof dns["nameserver-policy"] === "object"
    ? dns["nameserver-policy"]
    : {};
  var domestic = ["223.5.5.5", "119.29.29.29"];
  var extra = [
    "+.turingpic.com",
    "+.new.turingpic.com",
    "+.tencentcloudapi.com",
    "+.myqcloud.com",
    "+.cloudbase.net",
    "+.duitang.com",
    "+.dtstatic.com",
    "+.cancanyanxuan.xyz",
    "+.vivo.com.cn",
    "+.huawei.com",
    "+.oppomobile.com",
    "+.mi.com",
    "+.beian.gov.cn",
    "+.mps.gov.cn"
  ];
  var i;
  for (i = 0; i < extra.length; i++) policy[extra[i]] = domestic;
  dns["nameserver-policy"] = policy;
  return config;
}
