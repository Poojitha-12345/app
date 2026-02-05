#!/usr/bin/env python3

import requests
import sys
import json
from datetime import datetime, timedelta

class GraniteDispatchTester:
    def __init__(self, base_url="https://granite-tracker-4.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_results = []

    def log_test(self, name, success, details=""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
        
        self.test_results.append({
            "test": name,
            "success": success,
            "details": details
        })

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        
        if self.token:
            test_headers['Authorization'] = f'Bearer {self.token}'
        
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers, timeout=10)

            success = response.status_code == expected_status
            details = f"Status: {response.status_code}"
            
            if not success:
                details += f", Expected: {expected_status}"
                try:
                    error_data = response.json()
                    details += f", Response: {error_data}"
                except:
                    details += f", Response: {response.text[:200]}"
            
            self.log_test(name, success, details)
            
            if success:
                try:
                    return response.json()
                except:
                    return {"status": "success"}
            else:
                return None

        except Exception as e:
            self.log_test(name, False, f"Exception: {str(e)}")
            return None

    def test_seed_admin(self):
        """Test admin seeding"""
        return self.run_test("Seed Admin", "POST", "seed/admin", 200)

    def test_login(self, username="admin", password="admin123"):
        """Test login and get token"""
        data = {"username": username, "password": password}
        response = self.run_test("Admin Login", "POST", "auth/login", 200, data)
        
        if response and 'access_token' in response:
            self.token = response['access_token']
            print(f"   Token obtained: {self.token[:20]}...")
            return True
        return False

    def test_auth_me(self):
        """Test get current user"""
        return self.run_test("Get Current User", "GET", "auth/me", 200)

    def test_slab_count(self):
        """Test slab count endpoint"""
        return self.run_test("Get Slab Count", "GET", "slabs/count", 200)

    def test_create_slab(self):
        """Test slab creation"""
        slab_data = {
            "slab_id": f"GG-26-T-{datetime.now().strftime('%H%M%S')}",
            "length": 96.0,
            "width": 48.0,
            "thickness": 1.5,
            "quality": "commercial",
            "cutting_date": datetime.now().strftime("%Y-%m-%d"),
            "remarks": "Test slab for automation"
        }
        
        response = self.run_test("Create Slab", "POST", "slabs", 201, slab_data)
        if response:
            self.test_slab_id = response.get('slab_id')
            print(f"   Created slab: {self.test_slab_id}")
            return response
        return None

    def test_get_slabs(self):
        """Test get all slabs"""
        return self.run_test("Get All Slabs", "GET", "slabs", 200)

    def test_get_slab_by_id(self, slab_id):
        """Test get specific slab"""
        return self.run_test("Get Slab by ID", "GET", f"slabs/{slab_id}", 200)

    def test_dispatch_slab(self, slab_id):
        """Test slab dispatch"""
        dispatch_data = {
            "slab_id": slab_id,
            "vehicle_number": "KA-01-TEST-123",
            "party_name": "Test Party Ltd",
            "loaded_by": "Test Loader",
            "manual_entry": False
        }
        
        return self.run_test("Dispatch Slab", "POST", "dispatch", 201, dispatch_data)

    def test_get_dispatches(self):
        """Test get dispatches"""
        return self.run_test("Get Dispatches", "GET", "dispatch", 200)

    def test_daily_summary(self):
        """Test daily summary"""
        today = datetime.now().strftime("%Y-%m-%d")
        return self.run_test("Daily Summary", "GET", f"dispatch/summary?date={today}", 200)

    def test_export_slabs(self):
        """Test slab export"""
        return self.run_test("Export Slabs", "GET", "export/slabs", 200)

    def test_export_dispatches(self):
        """Test dispatch export"""
        start_date = (datetime.now() - timedelta(days=7)).strftime("%Y-%m-%d")
        end_date = datetime.now().strftime("%Y-%m-%d")
        return self.run_test("Export Dispatches", "GET", f"export/dispatches?start_date={start_date}&end_date={end_date}", 200)

    def test_get_parties(self):
        """Test get parties"""
        return self.run_test("Get Parties", "GET", "parties", 200)

    def test_get_vehicles(self):
        """Test get vehicles"""
        return self.run_test("Get Vehicles", "GET", "vehicles", 200)

    def test_get_users(self):
        """Test get users (admin only)"""
        return self.run_test("Get Users", "GET", "auth/users", 200)

    def test_create_user(self):
        """Test user creation (admin only)"""
        user_data = {
            "username": f"testuser_{datetime.now().strftime('%H%M%S')}",
            "password": "testpass123",
            "full_name": "Test User",
            "role": "operator"
        }
        
        response = self.run_test("Create User", "POST", "auth/register", 201, user_data)
        if response:
            self.test_user_id = response.get('id')
            return response
        return None

    def test_delete_user(self, user_id):
        """Test user deletion (admin only)"""
        return self.run_test("Delete User", "DELETE", f"auth/users/{user_id}", 200)

    def test_bulk_import_slabs(self):
        """Test bulk import API with sample data"""
        sample_slabs = [
            {
                "slab_id": f"BULK-TEST-{datetime.now().strftime('%H%M%S')}-001",
                "length": 96.0,
                "width": 48.0,
                "thickness": 1.5,
                "quality": "commercial",
                "cutting_date": "2026-01-15",
                "remarks": "Bulk test slab 1"
            },
            {
                "slab_id": f"BULK-TEST-{datetime.now().strftime('%H%M%S')}-002", 
                "length": 120.0,
                "width": 60.0,
                "thickness": 2.0,
                "quality": "low_commercial",
                "cutting_date": "2026-01-16",
                "remarks": "Bulk test slab 2"
            }
        ]
        
        response = self.run_test("Bulk Import Slabs", "POST", "slabs/bulk-import", 200, {"slabs": sample_slabs})
        
        if response:
            print(f"   Success: {response.get('success', 0)} | Failed: {response.get('failed', 0)}")
            if response.get('errors'):
                print(f"   Errors: {response['errors'][:3]}")  # Show first 3 errors
        
        return response

    def test_inventory_analytics(self):
        """Test inventory analytics API"""
        response = self.run_test("Inventory Analytics", "GET", "analytics/inventory", 200)
        
        if response:
            summary = response.get('summary', {})
            print(f"   Total Slabs: {summary.get('total_slabs', 0)}")
            print(f"   Available: {summary.get('available_slabs', 0)}")
            print(f"   Dispatched: {summary.get('dispatched_slabs', 0)}")
            print(f"   Total Sq.Ft: {summary.get('total_sqft', 0)}")
            
            # Validate response structure
            required_keys = ['summary', 'quality_distribution', 'monthly_trend']
            missing_keys = [key for key in required_keys if key not in response]
            if missing_keys:
                print(f"   ⚠️ Missing keys in response: {missing_keys}")
        
        return response

    def test_dispatch_trend_analytics(self):
        """Test dispatch trend analytics API"""
        response = self.run_test("Dispatch Trend Analytics", "GET", "analytics/dispatch-trend?days=30", 200)
        
        if response:
            print(f"   Total Dispatches: {response.get('total_dispatches', 0)}")
            print(f"   Total Sq.Ft: {response.get('total_sqft', 0)}")
            print(f"   Daily Trend Points: {len(response.get('daily_trend', []))}")
            print(f"   Top Parties: {len(response.get('top_parties', []))}")
            print(f"   Top Vehicles: {len(response.get('top_vehicles', []))}")
            
            # Validate response structure
            required_keys = ['daily_trend', 'top_parties', 'top_vehicles', 'total_dispatches', 'total_sqft']
            missing_keys = [key for key in required_keys if key not in response]
            if missing_keys:
                print(f"   ⚠️ Missing keys in response: {missing_keys}")
        
        return response

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting Galaxy Granite Dispatch System API Tests")
        print("=" * 60)
        
        # Test 1: Seed admin
        self.test_seed_admin()
        
        # Test 2: Login
        if not self.test_login():
            print("❌ Login failed - stopping tests")
            return False
        
        # Test 3: Auth verification
        self.test_auth_me()
        
        # Test 4: Slab operations
        self.test_slab_count()
        created_slab = self.test_create_slab()
        self.test_get_slabs()
        
        if created_slab:
            slab_id = created_slab.get('slab_id')
            self.test_get_slab_by_id(slab_id)
            
            # Test 5: Dispatch operations
            dispatch_result = self.test_dispatch_slab(slab_id)
            if dispatch_result:
                self.test_get_dispatches()
                self.test_daily_summary()
        
        # Test 6: Export operations
        self.test_export_slabs()
        self.test_export_dispatches()
        
        # Test 7: Autocomplete data
        self.test_get_parties()
        self.test_get_vehicles()
        
        # Test 8: User management (admin only)
        self.test_get_users()
        created_user = self.test_create_user()
        if created_user and hasattr(self, 'test_user_id'):
            self.test_delete_user(self.test_user_id)
        
        # Test 9: NEW FEATURES - Analytics APIs
        print("\n🆕 Testing New Analytics Features...")
        self.test_inventory_analytics()
        self.test_dispatch_trend_analytics()
        
        # Test 10: NEW FEATURES - Bulk Import
        print("\n🆕 Testing New Bulk Import Feature...")
        self.test_bulk_import_slabs()
        
        # Print results
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return True
        else:
            print("⚠️  Some tests failed. Check the details above.")
            return False

def main():
    tester = GraniteDispatchTester()
    success = tester.run_all_tests()
    
    # Save detailed results
    with open('/app/backend_test_results.json', 'w') as f:
        json.dump({
            'timestamp': datetime.now().isoformat(),
            'total_tests': tester.tests_run,
            'passed_tests': tester.tests_passed,
            'success_rate': (tester.tests_passed / tester.tests_run * 100) if tester.tests_run > 0 else 0,
            'results': tester.test_results
        }, f, indent=2)
    
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())