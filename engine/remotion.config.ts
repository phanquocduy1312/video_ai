// Cau hinh Remotion cho engine. Khi dung Node API thi file nay khong co tac dung.
import { Config } from "@remotion/cli/config";

Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
