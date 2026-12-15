// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Brezza Café POS';

  @override
  String get signInTitle => 'Staff Sign-In';

  @override
  String get emailLabel => 'Email address';

  @override
  String get passwordLabel => 'Password';

  @override
  String get signInButton => 'Sign in';

  @override
  String get pinLoginTitle => 'Staff PIN Unlock';

  @override
  String get posTerminalTitle => 'POS Register';

  @override
  String get ownerOverviewTitle => 'Owner Overview';

  @override
  String get kdsTitle => 'Kitchen Display';

  @override
  String get tablesTitle => 'Floor & Tables';

  @override
  String get ordersTitle => 'Orders';

  @override
  String get inventoryTitle => 'Inventory';

  @override
  String get customersTitle => 'Customers & Udharo';

  @override
  String get reportsTitle => 'Reports';

  @override
  String get settingsTitle => 'Settings';

  @override
  String get offlineBanner =>
      'Offline mode — cash sales queued in local outbox';

  @override
  String get checkoutButton => 'Collect Payment';

  @override
  String get placeOrderButton => 'Place Order';

  @override
  String get holdOrderButton => 'Hold Order';

  @override
  String get todaySales => 'Today\'s Sales';

  @override
  String get averageBill => 'Average Bill';

  @override
  String get expectedCash => 'Expected Cash';

  @override
  String get pendingApprovals => 'Pending Approvals';
}
