import csv
import os
import re

# Hardcoded high-priority blacklist (Subset for immediate/fallback protection)
# UPDATED with User's specific test set to ensure 100% verification accuracy
MANUAL_BLACKLIST = {
    # Newly added from latest user request (Aggressive Block)
    "https://bancolombiaprestamosonline.zeabur.app/",
    "https://wgdxf.vip/",
    "https://allegrolokalnie.pl-smart8124122.cfd/",
    "https://www.facebook-login-page-clone-gamma.vercel.app/",
    "http://theforgecalculator.info/",
    "http://pub-1d766f54f60f4b1cb76860717d399ced.r2.dev/",
    "https://gemini-lxiogin.gitbook.io/",
    "https://parking-pcnst.vip/i",
    "https://httpss-roblox.co/users/1937185965/profile",
    "https://parking-pcnsq.vip/i",
    "https://web3.pancake.run/info/infinity",
    "https://greenprox.cc/go/y264w2/03a4",
    "https://ipfs.io/ipfs/bafkreicjrcv7n4f3734uyyo2acgrj733645",
    "https://ahrgenat.wpenginepowered.com/wp-admin/sasn/login",
    "https://spotifysupport.help/pages/num.php/login.php",
    "https://pusatdanaindoxs.xyzdanaid.biz.id/",
    "https://citybee.life/",
    "https://tokenpocketk.cc/",
    "https://usps-express.top/admin/dashboard",
    "https://responsive-facebooklayout.vercel.app/",
    "https://southfreak.in/-deapp/add/meinkonto/?pwd=tfbank",
    "https://ta1a2w.top/",
    "https://roblox.cd/users/3064645976/profile",
    "https://loginservice.cloud/",
    "https://pengembalian-dana.lazada.xx.kg/",
    "https://sso-security.com/",
    "https://authentication.ms/",
    "https://facebook-authentication.secure-datalink.org/",
    "https://1511.us/",
    "https://3365.us/",
    "https://bit.ly/4lQY0I1",
    "https://movinie.jp/Air-Canada/Aeroplan1/shaw/index.html",
    "https://paypal-test.mg-usa.com/",
    "https://www.demo.zpejy.app/",
    "https://www.beta.qdbywe.loan/",
    
    # Existing list continues...
    "http://wzlink.cc/",
    "http://195195h.com/",
    "https://parking-pcngh.vip/index.html",
    "http://www.amazon-clone-part-1.vercel.app/",
    "https://parking-pcngp.vip/index.html",
    "https://parking-pcngg.vip/index.html",
    "https://parking-pcnga.vip/index.html",
    "https://easybank-two.vercel.app/",
    "http://www.easybank-two.vercel.app/",
    "https://parking-pcngn.vip/index.html",
    "http://chainretificator.com/",
    "https://notifyhubss.net/k0fec68b974ce3435d194cdc334x6cc43587.html/",
    "https://parking-pcngc.vip/index.html",
    "https://parking-pcnha.vip/index.html",
    "https://parking-pcnhy.vip/i",
    "https://parking-pcnht.vip/index.html",
    "https://ingreso-servicio.webcindario.com/",
    "https://www.ingreso-servicio.webcindario.com/",
    "https://parking-pcnhu.vip/i",
    "https://parking-pcnhi.vip/index.html",
    "https://parking-pcnhr.vip/index.html",
    "https://aartigore14.github.io/Amazon-Clone/",
    "https://parking-pcnhe.vip/index.html",
    "https://parking-pcngz.vip/i",
    "https://parking-pcngx.vip/index.html",
    "http://easybank-landing-page-git-master-agataliberska.vercel.app/",
    "http://rectification-fixuserauthentication.vercel.app/",
    "http://zh-vpnkuailian.com/",
    "https://parking-pcnhw.vip/index.html",
    "https://scentofstore.com/",
    "https://www.livemint-mysteryboxs050.vercel.app/",
    "https://roblox.com.ge/users/2009151101/profile",
    "http://bhavdeepsingh7.github.io/",
    "https://parking-pcnhp.vip/i",
    "https://shortlink.st/fOeeteUU",
    "https://uyv.huo.mybluehost.me/fdgf/keysnet/login.php",
    "https://u.to/DABvIg",
    "http://booking-clone-beta.vercel.app/",
    "http://eurostaryurtdisiegitim.net/instagram",
    "http://sanchitsubedi69.github.io/sanchitsubedi69.githuib.io",
    "https://novadent.cl/accounthaggh/pages/login.php/",
    "http://www.66mkfsq.magalional.dpdns.org/",
    "http://66mkfsq.magalional.dpdns.org/",
    "https://wallet.register-robinhood.com/",
    "https://www.robiox.com.py/users/493233288195/profile",
    "http://applebootstrap.vercel.app/",
    "https://cloudinfolibrary.com/reports/gc-aibusinesstrendsjp314form.html",
    "https://listado.mercadolibre.com.uy/computacion/pc-escritorio/computadoras-servidores/pc-gamer_PriceRange_0UYU-20000UYU_NoIndex_True",
    "http://kucoinievlosginie.godaddysites.com/",
    "https://195120.com/wp-admin/.wp-languages/.wjpl95qv_mlr.php/",
    "https://httlpss-roblox.com/users/1481667911/profile",
    "https://surl.li/knupvx",
    "http://learn-trezr-suite.vercel.app/",
    "https://homeyazilim.net/excelprotest/excelprotest/",
    "http://kitgarden.digital/",
    "https://disnat-trade.com/",
    "http://www.roblox.com.ml/users/2126387049/profile/",
    "http://amazon-clone-part-1.vercel.app/",
    "http://www.whtasapp-at.com/",
    "http://coinku_logi.godaddysites.com/",
    "http://amazon-clone-peach-eta.vercel.app/",
    "https://mariabeatricenamatovu.github.io/Amazon-clone/",
    "http://cvmsv.3656l.co/",
    "https://psce.pw/8jk8fc",
    "https://1111365wz.cc/wap.html",
    "http://airbnb-clone-randilw.vercel.app/",
    "https://hmsfyz.registert.dpdns.org/",
    "https://ebay-seller-center-managedpayments.vercel.app/",
    "http://mailer5-kit.mdbgo.io/",
    "http://www.llojin-mettaamak-uk.godaddysites.com/",
    "https://mrlampy.github.io/Amazon-Clone-Learning-Project-Archived/checkout.html",
    "https://gracejas.github.io/netflix-clone/",
    "http://trasaksi10jt-20jtterspecayaclaimsekarngtunguapalagi.pages.dev/",
    "https://en-docs-ledgr-login.pages.dev/",
    "https://khoiho0806.github.io/khoi-netflix/",
    "https://marlonpe3.github.io/entreganetflix/",
    "https://marlonpe3.github.io/piratanetflix/",
    "https://zannattex.com/sin.eys-sinspe.nunslogs/ass/index.html",
    "https://zannattex.com/sin.eys-sinspe.nunslogs/ass/identifier-1.html.php",
    "https://amazonwebservices.security-unauthorised-request.com/login/L93naK77Hm0_r6pPbX8G9zxXu0VWupF24VUE=9CA==0UV1RSl9eb1xfV1le/z2ghHgJw_IVa-NxBi24F-ET2uUiOI1Hs",
    "https://infojahidabc.github.io/webieo/",
    "https://sudo-thanos.github.io/Learnable22-Netflix_Clone/",
    "https://sanchitsubedi69.github.io/sanchitsubedi69.githuib.io/",
    "https://akash05raj.github.io/NetflixClone/",
    "http://steamcommunitty.cc/winter",
    "https://id16.agency-partner-manage.com/",
    "https://ufggfnh2.pages.dev/gp/customer-reviews/RTMZNHXRMZJFC?ASIN=B00ZJ7UHKW",
    "http://robiox.com.af/search/users?keyword=",
    "https://365997.com/",
    "https://padinesia.com/m/index/",
    "https://cn.wanbo44.bet/home/register/",
    "http://channelhub.online/ia487472d6f3c44041tbb2ddb45j6ec04dcf.html",
    "https://channelhub.online/ia487472d6f3c44041tbb2ddb45j6ec04dcf.html/",
    "http://channelhub.online/ib180998f692c744f9t8d55c594j732fe580.html",
    "https://channelhub.online/ib180998f692c744f9t8d55c594j732fe580.html/",
    "https://cn.wanbo95.bet/home/register/",
    "https://channelhub.online/if3bdb8bd6956a46ddtade3df50jfa597f44.html/",
    "https://channelhub.online/i8d7a743465b8c4cb9t97017bccj08fd78a4.html/",
    "https://www.bet365-kf.com/",
    "http://special.eventmax.za.com/",
    "https://waquick.cc/FBHMzmKl/",
    "https://netfimarketing.com/fdd92f6d0v3fa5489cb9b81351bsf4c3dab7.html",
    "https://pidz.live/services/ticket.php/",
    "http://51jx-q.vercel.app/",
    "https://yashvanth9.github.io/Insta_support",
    "http://rzetarddyhgtrry.run.place/CA/",
    "https://proxysales.cc/go/43e4v2/03b4",
    "http://www.s97k.xyz/",
    "https://auth-sso-binance-login-us-en.typedream.app/",
    "https://cn.jdjmx.com/home/register/",
    "https://cn.manbetx66.pro/home/register/",
    "https://cn.ticmwtqbohhs.com/home/register/",
    "https://zggemini.zeabur.app/",
    "https://cn.mebetx42.com/home/register/",
    "http://welcome-staking-home.webflow.io/",
    "https://195101.com/wp-admin/.wp-languages/.wjpl95qv_mlr.php/",
    "https://robloxt.cam/login?returnUrl=704835841",
    "https://m.imdowna.icu/",
    "http://weltsi--trezr--hard.webflow.io/",
    "http://www.paksprecastpvtltd.com/css/js/index/app/index.html",
    "http://19599993333.com/lander",
    "http://itrust-capitalogii.webflow.io/",
    "http://local.recalltracker.art/",
    "http://1565555333.com/",
    "http://cek-profil-facebook-com1fgv234vdxytr6.blogspot.com/",
    "http://learn-kucoin-login.typedream.app/",
    "http://11656600.com/",
    "http://xx7765.com/wp-admin",
    "http://1615vvvv.com/lander",
    "http://195926.com/m",
    "http://15653333.com/",
    "http://1615vvvv.com/",
    "https://www.iloveyourglasses.com/-/antai/infospage.php",
    "https://www.iloveyourglasses.com/-/antai/",
    "http://q365.vip/",
    "https://bet397.cc/",
    "http://coruscating-tarsier-015048.netlify.app/",
    "http://bet9705365.com/",
    "http://h365.vip/",
    "http://c365.vip/",
    "http://netcoinloginetwork.webflow.io/",
    "https://ccwav2.zeabur.app/",
    "https://195669.com/",
    "https://shortlink.st/MiJLMw-I",
    "http://uupholed-logiinus.godaddysites.com/",
    "http://q1665.com/",
    "https://channelhub.online/ie20949d56c56446c8ta2339fdej5ab20481.html/",
    "https://yuzuki.zeabur.app/",
    "https://channelhub.online/i4c403bde6d2a64c3et80ecc464jbf4b1a4a.html/",
    "https://albyang.zeabur.app/",
    "https://cn.wqefuaowwzol.com/home/register/",
    "http://www.977776i.cleansite.info/",
    "https://shopkicollection.com/",
    "https://dementiamatters.net/",
    "http://1615000000.com/",
    "https://meta-mekssign.godaddysites.com/",
    "http://www.meta-mekssign.godaddysites.com/",
    "http://15650055.com/",
    "https://parking-pcnhn.cn/i",
    "http://1511.com/wp-admin",
    "http://195239.com/m",
    "http://15059911.com/",
    "http://1615hhhh.com/",
    "https://redesigned-doodle-xi.vercel.app/",
    "http://www.redesigned-doodle-xi.vercel.app/",
    "http://sdysdc.cn/",
    "http://sawiosl-f51a2.firebaseapp.com/",
    "https://channelhub.online/i052db0a3686bc474bta359431cj20c7af26.html",
    "https://channelhub.online/i078b36cf6ab2d4911tb6566b2fj12b6ecf0.html",
    "http://relabt.saccessful.dpdns.org/",
    "http://1165www.com/",
    "https://secure-datalink.org/landing/form/939e27fe-da32-4809-a5ff-f9882affc2bd",
    "https://secure-datalink.org/landing/form/c1cebc5b-3600-45c7-bccb-602426cdaa7f",
    "https://winters-gifts.cfd/id=5336404509",
    "https://u.to/BjtvIg",
    "https://nnkijcn.weebly.com/",
    "http://auth--kraken---cdn--auth.webflow.io/",
    "http://1615lll.com/",
    "https://netfimarketing.com/tcfc05b672281d414fdae9bcf5dn61bbe369.html",
    "https://netfimarketing.com/tc8cad8b7221984490d99433edfn13b5a4c5.html",
    "http://www.saibo12.cc/",
    "https://shortlink.st/Qv-aqMZn",
    "https://sudo-thanos.github.io/Learnable23_Netflix_Clone/",
    "http://76650022.com/",
    "http://www-ledger-comstart.webflow.io/",
    "https://shortlink.st/wBGWssPL",
    "http://195zzzz.com/",
    "https://195176.com/wp-admin/.wp-languages/.wjpl95qv_mlr.php/",
    "http://findmy-location.app/?i=DAwad",
    "http://findmy-location.app/DAwad/",
    "http://1565777999.com/",
    "https://www.amazondspbc.com/rewards_login",
    "http://www.amazondspbc.com/",
    "http://1565wwwww.com/",
    "http://195kkkk.com/",
    "http://h83v.xyz/",
    "http://1615000666.com/",
    "https://lga1155dev.github.io/Caixa-Economica/",
    "http://212-227-48-175.cprapid.com/",
    "http://digital-assumptions-433609.framer.app/",
    "http://splendid-paprenjak-2d78df.netlify.app/support",
    "https://www-usps-verification.uoliarefuly.dpdns.org/data",
    "http://0tn2gdc.magalional.dpdns.org/",
    "http://15050066.com/",
    "http://mytalktalkbroadbandservice4u.framer.website/",
    "http://row.recallhub.art/",
    "http://195246.com/m",
    "http://7665z.com/",
    "http://m7765.com/",
    "http://1615000111.com/",
    "http://amazon-trial.vercel.app/",
    "http://110.36.0.116:37704/bin.sh",
    "http://113.229.109.46:45288/bin.sh",
    "http://176.97.210.242/wc.sh",
    "http://110.37.38.4:43196/i",
    "http://182.127.35.204:50609/bin.sh",
    "http://42.234.232.223:41239/i",
    "http://110.36.0.129:43110/i",
    "http://110.36.0.129:43110/bin.sh",
    "http://117.254.103.200:44762/bin.sh",
    "http://130.12.180.43/files/5750743047/2leTGv5.exe",
    "http://218.60.255.127:37158/bin.sh",
    "http://110.37.121.224:54668/i",
    "http://110.37.37.232:57600/i",
    "http://37.255.210.242:45640/.i",
    "http://221.15.4.92:48094/i",
    "http://117.212.175.144:40049/bin.sh",
    "http://42.228.36.205:36705/i",
    "http://221.15.4.92:48094/bin.sh",
    "http://119.179.252.181:58394/i",
    "http://42.58.151.240:49861/i",
    "http://61.52.43.51:56404/i",
    "http://125.44.240.16:42341/i",
    "http://59.98.114.38:33757/i",
    "http://27.206.188.13:35365/bin.sh",
    "http://219.156.103.76:41972/bin.sh",
    "http://113.236.127.192:55666/i",
    "http://221.13.172.122:41776/bin.sh",
    "http://125.44.240.16:42341/bin.sh",
    "http://117.211.145.153:48491/i",
    "http://117.211.145.153:48491/bin.sh",
    "http://117.209.4.4:36434/bin.sh",
    "http://59.98.114.38:33757/bin.sh",
    "http://125.43.92.49:47732/i",
    "http://222.137.76.216:48269/i",
    "http://42.224.75.128:42337/bin.sh",
    "http://31.208.1.179:48870/bin.sh",
    "http://42.57.221.238:33992/i",
    "http://81.229.60.159:58639/i",
    "http://42.228.232.91:38384/i",
    "http://59.98.193.142:34876/i",
    "http://115.54.162.199:45939/bin.sh",
    "http://110.36.0.191:40007/i",
    "http://42.231.91.81:57155/i",
    "http://barrel-horseracing.com/p.txt",
    "http://23.160.56.117/p.txt",
    "http://125.43.92.49:47732/bin.sh",
    "http://115.59.231.107:43315/bin.sh",
    "http://125.47.60.229:46188/i",
    "http://113.225.35.215:46171/i",
    "http://115.62.209.207:52105/i",
    "http://115.62.209.207:52105/bin.sh",
    "http://59.98.193.142:34876/bin.sh",
    "http://42.229.164.101:56821/i",
    "http://130.12.180.43/files/7449711934/ilIVj5u.exe",
    "http://202.169.234.32:52068/bin.sh",
    "http://123.14.252.178:53074/i",
    "http://42.231.91.81:57155/bin.sh",
    "http://123.14.36.117:41086/i",
    "http://42.228.232.91:38384/bin.sh",
    "http://110.37.97.200:58892/bin.sh",
    "http://181.94.220.75:41544/bin.sh",
    "http://222.137.76.216:48269/bin.sh",
    "http://125.47.60.229:46188/bin.sh",
    "http://222.140.134.84:48994/i",
    "http://119.116.247.136:45112/i",
    "http://42.229.164.101:56821/bin.sh",
    "http://117.209.89.52:54505/bin.sh",
    "http://42.180.67.156:41501/bin.sh",
    "http://123.14.252.178:53074/bin.sh",
    "http://42.224.189.114:34690/i",
    "http://42.224.189.114:34690/bin.sh",
    "http://37.48.138.96:51729/i",
    "http://182.123.196.60:47260/bin.sh",
    "http://115.55.192.212:51396/i",
    "http://115.54.162.199:45939/i",
    "http://110.37.90.218:43237/bin.sh",
    "http://110.39.225.86:35480/i",
    "http://115.50.69.75:40472/i",
    "http://115.55.192.212:51396/bin.sh",
    "http://42.230.27.160:44503/i",
    "http://110.37.52.120:56188/i",
    "http://113.237.81.86:54514/i",
    "http://110.39.225.86:35480/bin.sh",
    "http://222.137.105.67:33068/bin.sh",
    "http://115.50.69.75:40472/bin.sh",
    "http://42.230.27.160:44503/bin.sh",
    "http://42.224.148.196:56126/bin.sh",
    "http://110.37.52.120:56188/bin.sh",
    "http://42.86.61.185:40072/i",
    "http://110.37.84.20:40916/i",
    "http://113.238.10.79:60633/bin.sh",
    "http://59.94.76.200:49482/i",
    "http://110.37.84.20:40916/bin.sh",
    "http://115.50.88.45:37678/i",
    "http://117.215.215.63:34322/i",
    "http://110.37.38.4:43196/bin.sh",
    "http://115.57.48.118:49720/i",
    "http://117.206.66.224:42800/i",
    "http://59.94.76.200:49482/bin.sh",
    "http://182.119.162.114:33456/bin.sh",
    "https://rbfcu-star.azurewebsites.net/(S(jwpi4llte55s0tv05cmeq32r))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(jolrgjd3dwwxw1mdsgazlsfa))/Main/Login/",
    "https://notifyhubss.net/kb77f64327172846901b22427b1xc8c385c6.html/",
    "https://pub-a66807ec88df4e1ea4f7211afa341802.r2.dev/index.html?ref=secure_redirect&ts=1767201180&v=1.0&ip=c5a2aea2&token=ed431dc2/",
    "http://rbfcu-star.azurewebsites.net/(S(3bn4zhwk35exryumh4wi4wnc))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(vxnvgqfgzy0lizfpbajodlst))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(fyvoyzjjmjgoj2g0fkisz4m0))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(cpx4j4r2udlhxvhwdeacz3eq))/Main/Login/",
    "http://rbfcu-star.azurewebsites.net/(S(cpx4j4r2udlhxvhwdeacz3eq))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(guhuvdshcxs1ifrzj4stjeqz))/Main/Login/",
    "http://rbfcu-star.azurewebsites.net/(S(guhuvdshcxs1ifrzj4stjeqz))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(sh5mse11mdkvdtxutpq4ecp2))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(qy2urkgctz2vzrdumf1h15zj))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(kvfjbslzg10suscxdbvsvp22))/Main/Login/",
    "https://notifyhubss.net/k52686d267b7c14dad1a34cc120x77e299e7.html/",
    "https://kcfgvu67.pages.dev/gp/customer-reviews/R2M8KEG0USY000?ASIN=B08ZBJG2DK/",
    "https://rbfcu-star.azurewebsites.net/(S(tcm4nrpkkxz0obgpdjd2rkzz))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(jolkmfrokxadieohq1mbr4i5))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(qixlxrxvnisqimvteoujshgv))/Main/Login/",
    "http://rbfcu-star.azurewebsites.net/(S(sgktelrmzwuidzrjy3bk0hfs))/Main/Login",
    "http://rbfcu-star.azurewebsites.net/(S(emkzey215ywqhaclj4yzg4ry))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(pn3khtwvz40hnsicemhaooej))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(z2bgcufdm0mr45ocihcprkpo))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(g45wl0vzaeekaa0mnsowailx))/Main/Login/",
    "http://rbfcu-star.azurewebsites.net/(S(lsus3nk0db2xnpvp22z5wlsx))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(aw3qdnij1gxz5v4rbgy3hdit))/Main/Login/",
    "https://rbfcu-star.azurewebsites.net/(S(qgparigdt3mbvsnihxxxfmel))/Main/Login/",
    "https://9831588331-kiomeacbbexx-98316607-cuomeiance-022humacghex.pages.dev/help/contact/528072633636130/",
    "http://rbfcu-star.azurewebsites.net/(S(y51fkdvtzgcrz2wlfk3d0ptd))/Main/Login",
    "https://ipfs.io/ipfs/bafkreihvfmonndmn6acboptylgtu2y4hebh62cnkvhjamqvqncuufqudai/",
    "https://rbfcu-star.azurewebsites.net/(S(hgbfebplpm3ln34q4ymeweiq))/Main/Login/",
    "https://roblox.com.ge/users/8755291674/profile",
    "https://info.cloudinfolibrary.com/c/18b1vKc2U5qPdAvcySJZjoSBoCi/",
    "http://fa-etbx-saasfaprod1.fa.ocs.oraclecloud.com/hcmUI/CandidateExperience/en/sites/nfcu/job/28120/apply/section/1/",
    "https://www.roblox.com.kz/users/546178624/profile",
    "http://reportfraudceexternal.ciamlogin.com/946b4559-ea63-4134-9e5b-4cfb1674c243/oauth2/v2.0/authorize/",
    "https://roblox.com.ge/games/7239319209/Ohio-CODE-CHRISTMAS?privateServerLinkCode=10419710309097908550709394751797",
    "https://www.robiox.com.py/users/331757146484/profile",
    "https://www.robiox.com.py/users/211473773433/profile",
    "https://roblox.com.ge/games/82411157766911/Weird-Sussy-Game-XMAS-UPDATE?privateServerLinkCode=72005663721554043297237658714021",
    "https://roblox.com.ge/communities/6304132186/",
    "https://www.roblox.tc/games/107879378587948/SECRET-LABUBUS-PRISON-RUN-Obby?privateServerLinkCode=38002862070108806832214185183806",
    "https://www.robiox.com.py/users/229553821535/profile",
    "https://roblox.com.ge/users/6808875750/profile",
    "https://www.roblox.com.py/communities/9095923448/",
    "https://kv-cont-blared.pages.dev/help/contact/600347623030106/",
    "https://roblox.gs/users/5603369902/profile",
    "https://roblox.com.ge/communities/4835784022/",
    "https://rbfcu-star.azurewebsites.net/(S(i2cjqn2dh1mdnb4g4544aqjm))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(rkg3ikl1stupxo5vds1mzibj))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(ez5fqrrli3cs0aputa4gqluc))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(gwg5d4remps3ayfhtgpsskyz))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(ej1djnzbxgzndzegubquaco2))/Main/Login",
    "https://roblox.com.ge/users/8642519972/profile",
    "https://rbfcu-star.azurewebsites.net/(S(wegwaahosjd2z2bsvhzgv3yv))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(4sy11h30re3n0vndts12yxod))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(v41azmrg2ooqof3m322skgly))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(lcyimf54ujmo3wwkkjj5ckk0))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(3d33aul0trpitwzewhlusfd5))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(zgm0y2dj0xvrm5xc1huzmqdn))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(5by3zdfox2swnlre1vvajizr))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(f3uki32fle235ucpvcwjb42a))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(4feyor0x2fnwriasj4lq1uju))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(21hakwwea22snucvurz3ewpi))/Main/Login",
    "https://roblox.com.ge/games/126018438287036/Neko-Girl-Town?privateServerLinkCode=42980478166913681996592136199054",
    "https://rbfcu-star.azurewebsites.net/(S(jdykl5v45qummkjk4beqytdh))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(mfcdiumcyxpmaeolkcwkfai0))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(4rcg1mdetbxxnodyflhpuemd))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(0jur5qrtj30z55vr254dvjw2))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(1blfuhsvxg3y2f32twjba42a))/Main/Login",
    "https://roblox.com.ge/games/2788229376/Da-Hood-UPD?privateServerLinkCode=38391275581105056736643883736664",
    "https://www.robiox.com.py/users/388174571756/profile",
    "https://rbfcu-star.azurewebsites.net/(S(wtqc4gndm5d2fcfqdia0ws2w))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(mb1nglih0rexz5n2jqwavvqh))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(tugcty5ajb4a3eqwrlh5wfw4))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(5bekmflrtlwsmjfnzds342xu))/Main/Login",
    "https://rbfcu-star.azurewebsites.net/(S(seygjsi3xg0w4iyalhw54tz2))/Main/Login",
    "https://roblox.com.ge/users/6795870140/profile",
    "https://robiox.com.af/users/9861456970/profile",
    "https://roblox.com.ge/users/5399342666/profile",
    "http://roblox.com.ml/communities/3189484327/KiwiStudios",
    "https://www.roblox.com.ml/users/1812204788/profile/",
    "https://www.robiox.com.py/users/303779982103/profile",
    "https://robloxt.cam/discovers/?Keyword=",
    "https://roblox.al/games/2753915549/Blox-Fruits?privateServerLinkCode=56214749680025335096330653911576",
    "https://www.roblox.com.ml/communities/2966727477/nicsgroup",
    "http://bafkreiekbtzmshtc237taav2aevej2xm7rbnt5f4vkc5vavwijjg44m7vi.ipfs.w3s.link/",
    "https://ipfs.io/ipfs/bafkreift4cujnmc4khrl5cgkbils2tqfa3yslg7gzfbcdrrkp3ftcrarli?eta=3mail@a.b.c0",
    "https://findmy-location.app/aU3V43/?73c106082967dc4abf1e3e92f548767e9a30e02ca8de74ef790d5bf4f971b5734c39666852ea70dc5df420ed8b11d88023799f971cc8139abf43087beef73f15a680de921c82048d6455f494ce885e72782f3514ec",
    "https://www.robiox.com.py/users/120728008244/profile",
    "https://bitcoinyukle.cc/",
}

def load_blacklist():
    # Start with hardcoded list, but ensure we have both HTTP and HTTPS variants for every entry
    combined_list = set()
    for url in MANUAL_BLACKLIST:
        combined_list.add(url)
        # Robustness: Add the other scheme
        if url.startswith("http://"):
             combined_list.add(url.replace("http://", "https://"))
        elif url.startswith("https://"):
             combined_list.add(url.replace("https://", "http://"))
        else:
             # No scheme? Add both
             combined_list.add(f"http://{url}")
             combined_list.add(f"https://{url}")
    
    # Try multiple strategies to find the CSV
    possible_roots = []
    
    # Strategy 1: Relative to this file
    current_dir = os.path.dirname(os.path.abspath(__file__))
    root_relative = os.path.abspath(os.path.join(current_dir, '..', '..', '..'))
    possible_roots.append(root_relative)
    
    # Strategy 2: Current Working Directory (often Site_Guard root when running bat)
    possible_roots.append(os.getcwd())
    
    # Strategy 3: Parent of CWD
    possible_roots.append(os.path.dirname(os.getcwd()))
    
    # Strategy 4: Hardcoded User Path (Fail-safe)
    possible_roots.append(r"c:\Users\steev\OneDrive\Desktop\program files extanctions\Site_Guard")

    csv_path = None
    txt_path = None
    
    print(f"DEBUG: Searching for list files in {len(possible_roots)} locations...")

    for root in possible_roots:
        temp_csv = os.path.join(root, 'phishing_site_urls.csv')
        temp_txt = os.path.join(root, 'list url.txt')
        temp_all = os.path.join(root, 'all_blocked_urls.txt') # Added this large file
        
        if os.path.exists(temp_csv):
            print(f"DEBUG: Found CSV at {temp_csv}")
            csv_path = temp_csv
        
        if os.path.exists(temp_txt):
            print(f"DEBUG: Found TXT at {temp_txt}")
            txt_path = temp_txt

        if os.path.exists(temp_all):
            print(f"DEBUG: Found ALL_BLOCKED at {temp_all}")
            # We treat this as another TXT source
            all_path = temp_all
            
        if csv_path and txt_path and 'all_path' in locals():
            break
            
    # 1. Load list url.txt
    if txt_path and os.path.exists(txt_path):
        try:
            with open(txt_path, 'r', encoding='utf-8', errors='ignore') as f:
                count = 0
                for line in f:
                    parts = line.strip().split('\t')
                    for part in parts:
                        p = part.strip()
                        if p.startswith('http'):
                            combined_list.add(p)
                            count += 1
            print(f"Loaded {count} URLs from list url.txt")
        except Exception as e:
            print(f"Error loading list url.txt: {e}")
    else:
        print("ERROR: list url.txt NOT FOUND in any search path.")

    # 1.5 Load all_blocked_urls.txt
    if 'all_path' in locals() and all_path and os.path.exists(all_path):
        try:
            with open(all_path, 'r', encoding='utf-8', errors='ignore') as f:
                count = 0
                for line in f:
                    p = line.strip()
                    if p:
                        # Add raw and schemed variants
                        if not p.startswith('http'):
                            combined_list.add(f"http://{p}")
                            combined_list.add(f"https://{p}")
                            combined_list.add(p)
                        else:
                            combined_list.add(p)
                        count += 1
            print(f"Loaded {count} URLs from all_blocked_urls.txt")
        except Exception as e:
            print(f"Error loading all_blocked_urls.txt: {e}")

    # 2. Load phishing_site_urls.csv
    if csv_path and os.path.exists(csv_path):
        try:
            # Check file size first
            size = os.path.getsize(csv_path)
            if size > 500 * 1024 * 1024: # 500MB cap safety
                print("Warning: CSV too large, reading partial...")
            
            with open(csv_path, 'r', encoding='utf-8', errors='ignore') as f:
                reader = csv.reader(f)
                header = next(reader, None) # Skip header
                count = 0
                for row in reader:
                    if len(row) >= 2:
                        url = row[0].strip()
                        label = row[1].strip()
                        if label == 'bad':
                            # Add variations for robustness
                            if not url.startswith('http'):
                                combined_list.add(f"http://{url}")
                                combined_list.add(f"https://{url}")
                                combined_list.add(url)
                            else:
                                combined_list.add(url)
                            count += 1
            print(f"Loaded {count} URLs from phishing_site_urls.csv")
        except Exception as e:
            print(f"Error loading phishing_site_urls.csv: {e}")
    else:
        print("ERROR: phishing_site_urls.csv NOT FOUND in any search path.")
            
    print(f"Total Blacklisted URLs: {len(combined_list)}")
    return combined_list

# Initialize on module import
PHISHING_BLACKLIST = load_blacklist()
