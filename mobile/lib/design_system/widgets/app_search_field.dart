import 'dart:async';
import 'package:material_ui/material_ui.dart';

class AppSearchField extends StatefulWidget {
  const AppSearchField({
    super.key,
    required this.onChanged,
    this.controller,
    this.hintText = 'Search...',
    this.debounceDuration = const Duration(milliseconds: 300),
  });

  final ValueChanged<String> onChanged;
  final TextEditingController? controller;
  final String hintText;
  final Duration debounceDuration;

  @override
  State<AppSearchField> createState() => _AppSearchFieldState();
}

class _AppSearchFieldState extends State<AppSearchField> {
  TextEditingController? _internalController;
  Timer? _timer;

  TextEditingController get _effectiveController =>
      widget.controller ?? (_internalController ??= TextEditingController());

  @override
  void dispose() {
    _timer?.cancel();
    _internalController?.dispose();
    super.dispose();
  }

  void _onTextChanged(String value) {
    _timer?.cancel();
    _timer = Timer(widget.debounceDuration, () {
      widget.onChanged(value.trim());
    });
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final controller = _effectiveController;
    return TextField(
      controller: controller,
      onChanged: _onTextChanged,
      decoration: InputDecoration(
        hintText: widget.hintText,
        prefixIcon: const Icon(Icons.search),
        suffixIcon: controller.text.isNotEmpty
            ? IconButton(
                icon: const Icon(Icons.clear),
                onPressed: () {
                  controller.clear();
                  _timer?.cancel();
                  widget.onChanged('');
                  setState(() {});
                },
              )
            : null,
      ),
    );
  }
}
