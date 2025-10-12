#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Master Test Suite - Testet das gesamte Empfehlungssystem
Führt Tests für alle Komponenten aus:
1. Song Embeddings
2. Artist Embeddings
3. Event Embeddings
4. User Embeddings
5. Cross-Component Integration
"""

import os
import sys
import subprocess

ROOT_DIR = os.path.dirname(os.path.dirname(__file__))
TESTS_DIR = os.path.join(ROOT_DIR, "tests")

# ANSI Colors
GREEN = '\033[92m'
YELLOW = '\033[93m'
RED = '\033[91m'
BLUE = '\033[94m'
CYAN = '\033[96m'
BOLD = '\033[1m'
END = '\033[0m'


def print_header(text: str):
    """Druckt formatierte Überschrift"""
    print(f"\n{BOLD}{CYAN}{'='*70}")
    print(f"{text}")
    print(f"{'='*70}{END}\n")


def run_test_suite(test_name: str, test_file: str) -> tuple:
    """Führt eine Test-Suite aus und gibt Ergebnis zurück"""
    print_header(f"Running: {test_name}")
    
    test_path = os.path.join(TESTS_DIR, test_file)
    
    if not os.path.exists(test_path):
        print(f"{YELLOW}⚠️  Test file not found: {test_file}{END}")
        return (0, 0, False)
    
    try:
        result = subprocess.run(
            [sys.executable, test_path],
            capture_output=True,
            text=True,
            timeout=60
        )
        
        # Parse output für Statistiken
        output = result.stdout
        print(output)
        
        # Extrahiere Test-Counts aus Output
        passed = 0
        total = 0
        
        for line in output.split('\n'):
            if 'Passed:' in line:
                try:
                    passed = int(line.split(':')[1].strip().split()[0])
                except:
                    pass
            if 'Total Tests:' in line:
                try:
                    total = int(line.split(':')[1].strip())
                except:
                    pass
        
        success = (result.returncode == 0)
        return (passed, total, success)
        
    except subprocess.TimeoutExpired:
        print(f"{RED}✗ TIMEOUT: Test took too long{END}")
        return (0, 0, False)
    except Exception as e:
        print(f"{RED}✗ ERROR: {str(e)}{END}")
        return (0, 0, False)


def main():
    """Main test runner"""
    print(f"\n{BOLD}{BLUE}")
    print("╔" + "="*68 + "╗")
    print("║" + " "*17 + "MASTER TEST SUITE - Full System" + " "*18 + "║")
    print("╚" + "="*68 + "╝")
    print(END)
    
    # Test-Suites
    test_suites = [
        ("Song Embeddings", "test_song_embeddings.py"),
        ("Artist Embeddings", "test_artist_embeddings.py"),
        ("Event Embeddings", "test_event_embeddings.py"),
        ("User Embeddings", "test_user_embeddings.py"),
        ("Integration Tests", "test_integration.py"),
    ]
    
    results = {}
    
    for test_name, test_file in test_suites:
        passed, total, success = run_test_suite(test_name, test_file)
        results[test_name] = {
            'passed': passed,
            'total': total,
            'success': success
        }
    
    # Gesamtzusammenfassung
    print_header("OVERALL SUMMARY")
    
    total_passed = sum(r['passed'] for r in results.values())
    total_tests = sum(r['total'] for r in results.values())
    all_success = all(r['success'] for r in results.values())
    
    print(f"{BOLD}Test Suite Results:{END}\n")
    
    for test_name, result in results.items():
        if result['total'] > 0:
            pass_rate = (result['passed'] / result['total'] * 100)
            status = f"{GREEN}✓" if result['success'] else f"{RED}✗"
            print(f"{status} {test_name:25} {END} {result['passed']:2}/{result['total']:2} ({pass_rate:5.1f}%)")
        else:
            print(f"{YELLOW}⚠  {test_name:25} {END} (Not Available)")
    
    print(f"\n{BOLD}Overall:{END}")
    print(f"  Total Tests: {total_tests}")
    print(f"  Passed: {GREEN}{total_passed}{END}")
    print(f"  Failed: {RED}{total_tests - total_passed}{END}")
    
    if total_tests > 0:
        overall_pass_rate = (total_passed / total_tests * 100)
        print(f"  Pass Rate: {BOLD}{overall_pass_rate:.1f}%{END}")
        
        print()
        if all_success and overall_pass_rate == 100:
            print(f"{GREEN}{BOLD}✓ ALL SYSTEMS GO! System is ready for production.{END}")
        elif overall_pass_rate >= 90:
            print(f"{YELLOW}{BOLD}⚠️  MOSTLY PASSING - Some issues to address.{END}")
        elif overall_pass_rate >= 70:
            print(f"{YELLOW}{BOLD}⚠️  NEEDS ATTENTION - Multiple issues detected.{END}")
        else:
            print(f"{RED}{BOLD}✗ CRITICAL ISSUES - System needs major fixes.{END}")
    
    print()
    
    # Exit code
    sys.exit(0 if all_success else 1)


if __name__ == "__main__":
    main()
