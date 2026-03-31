#include <iostream>
using namespace std;

int factorial(int n) {
    if (n <= 1) return 1;
    return n * factorial(n - 1);
}

int main() {
    int x = 5;
    int result = factorial(x);

    cout << "Factorial of " << x << " = " << result << endl;

    int* ptr = &x;
    *ptr = 10;

    cout << "x is now: " << x << endl;

    return 0;
}