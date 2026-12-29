// Liquid Glass. Copyright 2026 TTflysky / tang-changxu. See LICENSE.
// Start Node without a console window. Never use a shell to interpret paths.
using System;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class StudioLauncher {
    [STAThread]
    private static int Main(string[] args) {
        try {
            bool check = args.Length == 3 && args[2] == "--no-open";
            if ((!check && args.Length != 2) || !File.Exists(args[0]) || !File.Exists(args[1]) ||
                !String.Equals(Path.GetFileName(args[0]), "node.exe", StringComparison.OrdinalIgnoreCase) ||
                Path.GetFileName(args[1]) != "studio.cjs") {
                throw new ApplicationException("请检查 Node.js 与液态玻璃技能路径，重新生成桌面快捷方式。");
            }
            var start = new ProcessStartInfo {
                FileName = args[0],
                Arguments = "\"" + args[1] + "\"" + (check ? " --no-open" : ""),
                WorkingDirectory = Path.GetDirectoryName(args[1]),
                UseShellExecute = false,
                CreateNoWindow = true,
                WindowStyle = ProcessWindowStyle.Hidden,
                RedirectStandardError = true,
                StandardErrorEncoding = System.Text.Encoding.UTF8
            };
            using (var process = Process.Start(start)) {
                if (process.WaitForExit(2700) && process.ExitCode != 0) {
                    string error = process.StandardError.ReadToEnd().Trim();
                    if (check) return 1;
                    throw new ApplicationException(error.Length < 180 && error.Length > 0 ? error :
                        "调试台启动失败。请检查 Node.js 版本、本机方案目录和 47219 端口。");
                }
            }
            return 0;
        } catch (Exception ex) {
            MessageBox.Show(ex.Message, "液态玻璃调试台", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }
}
