#!/usr/bin/env python3
"""
判例クローラーのスケジューラー設定
Windows: タスクスケジューラ
macOS/Linux: cron
"""

import os
import sys
import subprocess
from pathlib import Path


def setup_windows_task():
    """Windowsタスクスケジューラに登録"""
    script_dir = Path(__file__).parent.absolute()
    python_exe = sys.executable
    crawler_script = script_dir / "hanrei_crawler.py"
    
    # バッチファイルを作成
    batch_file = script_dir / "run_crawler.bat"
    batch_content = f'''@echo off
cd /d "{script_dir}"
"{python_exe}" "{crawler_script}" crawl
'''
    with open(batch_file, 'w', encoding='utf-8') as f:
        f.write(batch_content)
    
    print(f"✅ バッチファイルを作成しました: {batch_file}")
    
    # タスクスケジューラ用XMLを作成
    xml_content = f'''<?xml version="1.0" encoding="UTF-16"?>
<Task version="1.2" xmlns="http://schemas.microsoft.com/windows/2004/02/mit/task">
  <RegistrationInfo>
    <Description>判例を週1回自動クロールします</Description>
  </RegistrationInfo>
  <Triggers>
    <WeeklyTrigger>
      <StartBoundary>2024-01-01T03:00:00</StartBoundary>
      <Enabled>true</Enabled>
      <DaysOfWeek>
        <Sunday />
      </DaysOfWeek>
      <WeeksInterval>1</WeeksInterval>
    </WeeklyTrigger>
  </Triggers>
  <Principals>
    <Principal id="Author">
      <LogonType>InteractiveToken</LogonType>
      <RunLevel>LeastPrivilege</RunLevel>
    </Principal>
  </Principals>
  <Settings>
    <MultipleInstancesPolicy>IgnoreNew</MultipleInstancesPolicy>
    <DisallowStartIfOnBatteries>false</DisallowStartIfOnBatteries>
    <StopIfGoingOnBatteries>false</StopIfGoingOnBatteries>
    <AllowHardTerminate>true</AllowHardTerminate>
    <StartWhenAvailable>true</StartWhenAvailable>
    <RunOnlyIfNetworkAvailable>true</RunOnlyIfNetworkAvailable>
    <IdleSettings>
      <StopOnIdleEnd>false</StopOnIdleEnd>
      <RestartOnIdle>false</RestartOnIdle>
    </IdleSettings>
    <AllowStartOnDemand>true</AllowStartOnDemand>
    <Enabled>true</Enabled>
    <Hidden>false</Hidden>
    <RunOnlyIfIdle>false</RunOnlyIfIdle>
    <WakeToRun>false</WakeToRun>
    <ExecutionTimeLimit>PT2H</ExecutionTimeLimit>
    <Priority>7</Priority>
  </Settings>
  <Actions Context="Author">
    <Exec>
      <Command>"{batch_file}"</Command>
      <WorkingDirectory>{script_dir}</WorkingDirectory>
    </Exec>
  </Actions>
</Task>
'''
    
    xml_file = script_dir / "hanrei_crawler_task.xml"
    with open(xml_file, 'w', encoding='utf-16') as f:
        f.write(xml_content)
    
    print(f"✅ タスク定義XMLを作成しました: {xml_file}")
    print()
    print("📋 タスクスケジューラへの登録方法:")
    print("=" * 50)
    print("方法1: 管理者権限のコマンドプロンプトで実行:")
    print(f'  schtasks /create /tn "HanreiCrawler" /xml "{xml_file}"')
    print()
    print("方法2: タスクスケジューラGUIから:")
    print("  1. タスクスケジューラを開く（taskschd.msc）")
    print("  2. 「タスクのインポート」を選択")
    print(f"  3. {xml_file} を選択")
    print()
    print("📅 スケジュール: 毎週日曜日 午前3時")
    
    return batch_file, xml_file


def setup_cron():
    """Linux/macOS用のcron設定"""
    script_dir = Path(__file__).parent.absolute()
    python_exe = sys.executable
    crawler_script = script_dir / "hanrei_crawler.py"
    
    # シェルスクリプトを作成
    sh_file = script_dir / "run_crawler.sh"
    sh_content = f'''#!/bin/bash
cd "{script_dir}"
"{python_exe}" "{crawler_script}" crawl >> "{script_dir}/storage/hanrei/logs/cron.log" 2>&1
'''
    with open(sh_file, 'w', encoding='utf-8') as f:
        f.write(sh_content)
    os.chmod(sh_file, 0o755)
    
    print(f"✅ シェルスクリプトを作成しました: {sh_file}")
    
    cron_line = f'0 3 * * 0 "{sh_file}"'
    print()
    print("📋 cronへの登録方法:")
    print("=" * 50)
    print("以下のコマンドを実行してcrontabを編集:")
    print("  crontab -e")
    print()
    print("以下の行を追加:")
    print(f"  {cron_line}")
    print()
    print("📅 スケジュール: 毎週日曜日 午前3時")
    
    return sh_file


def main():
    print("🤖 判例クローラー スケジューラー設定")
    print("=" * 50)
    print()
    
    if sys.platform == "win32":
        setup_windows_task()
    else:
        setup_cron()
    
    print()
    print("💡 手動でクロールを実行するには:")
    print("  python hanrei_crawler.py crawl   # 通常実行（7日経過後のみ）")
    print("  python hanrei_crawler.py force   # 強制実行")
    print("  python hanrei_crawler.py status  # 状態確認")


if __name__ == "__main__":
    main()
