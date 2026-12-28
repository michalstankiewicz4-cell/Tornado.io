/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, fract, dot, vec2, float, mod, cos, sin, floor, mix, Loop, int, If, sqrt, sub, abs, clamp, mul, smoothstep, add, max, min, select, Continue, length, vec4, div, exp } from 'three/tsl';
import { uTm, uOp } from '../dane.js';


export const hs = /*@__PURE__*/ Fn( ( [ p, s ] ) => {

	const q = vec3( fract( vec3( p.xyx.add( s.mul( 17.13 ) ) ).mul( .1031 ) ) ).toVar();
	q.addAssign( dot( q, q.yzx.add( 33.33 ) ) );

	return fract( q.x.add( q.y ).mul( q.z ) );

}, { p: 'vec2', s: 'float', return: 'float' } );

export const h22 = /*@__PURE__*/ Fn( ( [ p, s ] ) => {

	return vec2( hs( p, s ), hs( p, s.add( 3.7 ) ) );

}, { p: 'vec2', s: 'float', return: 'vec2' } );

export const gd = /*@__PURE__*/ Fn( ( [ i, f, e, P, s ] ) => {

	const a = float( hs( mod( i.add( e ), vec2( P ) ), s ).mul( 6.2831853 ) ).toVar();

	return dot( vec2( cos( a ), sin( a ) ), f.sub( e ) );

}, { i: 'vec2', f: 'vec2', e: 'vec2', P: 'float', s: 'float', return: 'float' } );

export const gn = /*@__PURE__*/ Fn( ( [ p, P, s ] ) => {

	const i = vec2( floor( p ) ).toVar(), f = vec2( p.sub( i ) ).toVar();
	const u = vec2( f.mul( f ).mul( f ).mul( f.mul( f.mul( 6. ).sub( 15. ) ).add( 10. ) ) ).toVar();

	return mix( mix( gd( i, f, vec2( 0., 0. ), P, s ), gd( i, f, vec2( 1., 0. ), P, s ), u.x ), mix( gd( i, f, vec2( 0., 1. ), P, s ), gd( i, f, vec2( 1., 1. ), P, s ), u.x ), u.y ).mul( 1.45 );

}, { p: 'vec2', P: 'float', s: 'float', return: 'float' } );

export const wo = /*@__PURE__*/ Fn( ( [ p, P, s ] ) => {

	const i = vec2( floor( p ) ).toVar(), f = vec2( p.sub( i ) ).toVar();
	const a = float( 9. ).toVar(), b = float( 9. ).toVar();

	Loop( { start: int( - 1 ), end: 2, name: 'y' }, ( { y } ) => {

		Loop( { start: int( - 1 ), end: 2, name: 'x' }, ( { x } ) => {

			const e = vec2( x, y ).toVar();
			const r = vec2( e.add( h22( mod( i.add( e ), vec2( P ) ), s ).mul( .9 ) ).add( .05 ).sub( f ) ).toVar();
			const d = float( dot( r, r ) ).toVar();

			If( d.lessThan( a ), () => {

				b.assign( a );
				a.assign( d );

			} ).ElseIf( d.lessThan( b ), () => {

				b.assign( d );

			} );

		} );

	} );

	return sqrt( vec2( a, b ) );

}, { p: 'vec2', P: 'float', s: 'float', return: 'vec2' } );

export const fbm = /*@__PURE__*/ Fn( ( [ u, P_immutable, s, n ] ) => {

	const P = float( P_immutable ).toVar();
	const a = float( 0. ).toVar(), w = float( .5 ).toVar();

	Loop( n, ( { i } ) => {

		a.addAssign( w.mul( gn( u.mul( P ), P, s.add( float( i ) ) ) ) );
		P.mulAssign( 2. );
		w.mulAssign( .5 );

	} );

	return a;

}, { u: 'vec2', P: 'float', s: 'float', n: 'int', return: 'float' } );

export const rid = /*@__PURE__*/ Fn( ( [ u, P_immutable, s, n ] ) => {

	const P = float( P_immutable ).toVar();
	const a = float( 0. ).toVar(), w = float( .5 ).toVar(), p = float( 1. ).toVar();

	Loop( n, ( { i } ) => {

		const v = float( sub( 1., abs( gn( u.mul( P ), P, s.add( float( i ) ) ) ).mul( 1.7 ) ) ).toVar();
		v.mulAssign( v );
		a.addAssign( w.mul( v ).mul( p ) );
		p.assign( clamp( v.mul( 1.5 ), 0., 1. ) );
		P.mulAssign( 2. );
		w.mulAssign( .52 );

	} );

	return a;

}, { u: 'vec2', P: 'float', s: 'float', n: 'int', return: 'float' } );

export const H = /*@__PURE__*/ Fn( ( [ u, kn ] ) => {

	If( kn.lessThan( .5 ), () => {

		const q = vec2( u.add( mul( .035, vec2( fbm( u, 4., 31., 4 ), fbm( u, 4., 41., 4 ) ) ) ) ).toVar();
		const c = vec2( wo( q.mul( vec2( 7., 7. ) ), 7., 5. ) ).toVar(), e = vec2( wo( q.mul( 19. ), 19., 6. ) ).toVar();
		const cr = float( smoothstep( 0., .16, c.y.sub( c.x ) ).mul( .10 ).add( smoothstep( 0., .2, e.y.sub( e.x ) ).mul( .05 ) ) ).toVar();

		return clamp( add( .12, mul( .62, rid( q, 4., 1., 7 ) ) ).add( cr ).sub( mul( .10, c.x ) ), 0., 1. );

	} );

	If( kn.lessThan( 1.5 ), () => {

		const a = float( 0. ).toVar();
		const P = float( 14. ).toVar();
		const w = float( .42 ).toVar();

		Loop( 4, ( { i } ) => {

			const c = vec2( wo( u.mul( P ), P, add( 9., float( i ) ) ) ).toVar();
			a.addAssign( w.mul( sqrt( max( 0., sub( 1., c.x.mul( c.x ).mul( 2.2 ) ) ) ) ) );
			P.mulAssign( 2.1 );
			P.assign( floor( P ) );
			w.mulAssign( .55 );

		} );

		return clamp( a.mul( .9 ).add( mul( .16, fbm( u, 3., 51., 5 ) ) ), 0., 1. );

	} );

	If( kn.lessThan( 2.5 ), () => {

		const q = vec2( u.add( mul( .05, vec2( fbm( u, 5., 61., 4 ), fbm( u, 5., 71., 4 ) ) ) ) ).toVar();
		const c = vec2( wo( q.mul( 6. ), 6., 12. ) ).toVar(), e = vec2( wo( q.mul( 17. ), 17., 14. ) ).toVar();
		const cr = float( min( smoothstep( .0, .30, c.y.sub( c.x ) ), smoothstep( - .12, .34, e.y.sub( e.x ) ) ) ).toVar();

		return clamp( sub( 1., cr.mul( .85 ) ).sub( mul( .12, fbm( u, 8., 81., 4 ) ) ), 0., 1. );

	} );

	If( kn.greaterThan( 3.5 ).and( kn.lessThan( 4.5 ) ), () => {

		const q = vec2( u.add( mul( .03, vec2( fbm( u, 6., 101., 4 ), fbm( u, 6., 111., 4 ) ) ) ) ).toVar();
		const c = vec2( wo( q.mul( 6. ), 6., 22. ) ).toVar();
		const e = float( c.y.sub( c.x ) ).toVar();

		return clamp( sub( 1., smoothstep( .02, .17, e ) ).mul( .78 ).add( .10 ).add( mul( .12, fbm( u, 16., 121., 4 ) ) ), 0., 1. );

	} );

	If( kn.greaterThan( 4.5 ), () => {

		const h = float( 1. ).toVar();

		Loop( 3, ( { i } ) => {

			const P = float( select( i.equal( 0 ), 5., select( i.equal( 1 ), 9., 16. ) ) ).toVar();
			const q = vec2( u.mul( vec2( P.mul( 2.2 ), P.mul( .6 ) ) ) ).toVar();
			const PX = float( floor( P.mul( 2.2 ).add( .5 ) ) ).toVar(), PY = float( max( 1., floor( P.mul( .6 ).add( .5 ) ) ) ).toVar();
			q.assign( u.mul( vec2( PX, PY ) ) );
			q.x.addAssign( mul( .55, fbm( u, 4., add( 131., float( i ) ), 3 ) ) );
			const c = vec2( floor( q ) ).toVar(), f = vec2( q.sub( c ) ).toVar();

			Loop( { start: int( - 1 ), end: 1, name: 'k', condition: '<=' }, ( { k } ) => {

				const g = vec2( mod( c.add( vec2( k, 0. ) ), vec2( PX, PY ) ) ).toVar();
				const r = vec2( h22( g, add( 140., float( i ) ) ) ).toVar();

				If( hs( g, add( 150., float( i ) ) ).lessThan( .42 ), () => {

					Continue();

				} );

				const x = float( f.x.sub( float( k ) ).sub( .2 ).sub( mul( .6, r.x ) ) ).toVar(), y = float( f.y.sub( .5 ).mul( 2. ) ).toVar();
				const w = float( add( .10, mul( .12, r.y ) ).mul( sqrt( max( 0., sub( 1., y.mul( y ) ) ) ) ) ).toVar();

				If( w.greaterThan( .001 ), () => {

					h.assign( min( h, smoothstep( w.mul( .45 ), w.mul( 1.25 ), abs( x ) ).mul( .9 ).add( mul( .1, float( i ) ).mul( .4 ) ) ) );

				} );

			} );

		} );

		return clamp( h.mul( .92 ).add( mul( .08, fbm( u, 12., 161., 4 ) ) ), 0., 1. );

	} );

	const a = float( 0. ).toVar();

	Loop( 18, ( { i } ) => {

		const f = float( i ).toVar();
		const k = vec2( floor( add( 3., hs( vec2( f, 1. ), 2. ).mul( 9. ) ) ), floor( hs( vec2( f, 2. ), 2. ).sub( .5 ).mul( 13. ) ) ).toVar();
		a.addAssign( sin( mul( 6.2831853, dot( k, u ).add( hs( vec2( f, 3. ), 2. ) ) ) ).div( add( 1.5, length( k ).mul( .32 ) ) ) );

	} );

	return clamp( add( .5, a.mul( .055 ) ).add( mul( .16, fbm( u, 9., 91., 4 ) ) ), 0., 1. );

}, { u: 'vec2', kn: 'float', return: 'float' } );

export const kafelC = /*@__PURE__*/ Fn( ( [ u ] ) => {

	const q = vec2( u.add( mul( .03, vec2( fbm( u, 4., 231., 4 ), fbm( u, 4., 241., 4 ) ) ) ) ).toVar();
	const a = vec2( wo( q.mul( 5. ), 5., 211. ) ).toVar(), b = vec2( wo( q.mul( 12. ), 12., 212. ) ).toVar(), c = vec2( wo( q.mul( 27. ), 27., 213. ) ).toVar();
	const bl = float( sub( 1., min( a.x, 1. ) ).mul( .55 ).add( sub( 1., min( b.x, 1. ) ).mul( .30 ) ).add( sub( 1., min( c.x, 1. ) ).mul( .15 ) ) ).toVar();
	const f = float( fbm( u, 3., 201., 6 ) ).toVar();

	return vec4( clamp( bl.sub( .50 ).mul( 1.5 ).add( f.mul( .75 ) ).add( .5 ), 0., 1. ), clamp( add( .5, mul( .9, fbm( u, 5., 221., 6 ) ) ), 0., 1. ), bl, 1. );

}, { u: 'vec2', return: 'vec4' } );

export const kafel = /*@__PURE__*/ Fn( ( [ vUv, kn ] ) => {

	const e = float( 1. / 512. ).toVar();
	const h = float( H( vUv, kn ) ).toVar(), x = float( H( fract( vUv.add( vec2( e, 0. ) ) ), kn ).sub( H( fract( vUv.sub( vec2( e, 0. ) ) ), kn ) ) ).toVar(), y = float( H( fract( vUv.add( vec2( 0., e ) ) ), kn ).sub( H( fract( vUv.sub( vec2( 0., e ) ) ), kn ) ) ).toVar();
	const s = vec2( vec2( x, y ).div( mul( 2., e ) ).mul( select( kn.greaterThan( 2.5 ).and( kn.lessThan( 3.5 ) ), .16, select( kn.greaterThan( 4.5 ), .035, .050 ) ) ) ).toVar();
	const t = float( add( .5, mul( .75, fbm( vUv, 3., add( 21., kn ), 6 ) ) ).add( mul( .25, h.sub( .5 ) ) ) ).toVar();

	return vec4( clamp( s.mul( .5 ).add( .5 ), 0., 1. ), h, clamp( t, 0., 1. ) );

}, { vUv: 'vec2', kn: 'float', return: 'vec4' } );

export const h33 = /*@__PURE__*/ Fn( ( [ p_immutable ] ) => {

	const p = vec3( p_immutable ).toVar();
	p.assign( fract( p.mul( vec3( .1031, .1030, .0973 ) ) ) );
	p.addAssign( dot( p, p.yxz.add( 33.33 ) ) );

	return fract( p.xxy.add( p.yxx ).mul( p.zyx ) );

}, { p: 'vec3', return: 'vec3' } );

export const wo3 = /*@__PURE__*/ Fn( ( [ p, P ] ) => {

	const i = vec3( floor( p ) ).toVar(), f = vec3( p.sub( i ) ).toVar();
	const a = float( 9. ).toVar();

	Loop( { start: int( - 1 ), end: 2, name: 'z' }, ( { z } ) => {

		Loop( { start: int( - 1 ), end: 2, name: 'y' }, ( { y } ) => {

			Loop( { start: int( - 1 ), end: 2, name: 'x' }, ( { x } ) => {

				const e = vec3( x, y, z ).toVar();
				const r = vec3( e.add( h33( mod( i.add( e ), vec3( P ) ).add( P.mul( 3.1 ) ) ) ).sub( f ) ).toVar();
				a.assign( min( a, dot( r, r ) ) );

			} );

		} );

	} );

	return a;

}, { p: 'vec3', P: 'float', return: 'float' } );

export const klab = /*@__PURE__*/ Fn( ( [ vUv, zn ] ) => {

	const u = vec3( vUv, zn ).toVar();
	const a = float( sub( 1., min( wo3( u.mul( 4. ), 4. ), 1. ) ) ).toVar(), b = float( sub( 1., min( wo3( u.mul( 9. ), 9. ), 1. ) ) ).toVar(), c = float( sub( 1., min( wo3( u.mul( 19. ), 19. ), 1. ) ) ).toVar();

	return vec4( clamp( a.mul( .62 ).add( b.mul( .27 ) ).add( c.mul( .11 ) ), 0., 1. ), clamp( b.mul( .65 ).add( c.mul( .35 ) ), 0., 1. ), 0., 1. );

}, { vUv: 'vec2', zn: 'float', return: 'vec4' } );

export const kgT = /*@__PURE__*/ Fn( ( [ u ] ) => {

	const p = vec2( u.mul( 2.4 ) ).toVar();
	const g = vec2( 0. ).toVar();

	Loop( 4, ( { i } ) => {

		const fi = float( i ).toVar(), n = float( select( i.equal( 0 ), 12., select( i.equal( 1 ), 9., select( i.equal( 2 ), 7., 5. ) ) ) ).toVar();
		const c = float( div( 2.4, n ) ).toVar();
		const q = vec2( p.div( c ) ).toVar(), ic = vec2( floor( q ) ).toVar();
		const w = float( hs( ic, add( 301., fi ) ) ).toVar(), T = float( add( .62, mul( .25, fi ) ) ).toVar();
		const t = float( uTm.div( T ).add( w ) ).toVar(), k = float( floor( t ) ).toVar(), f = float( t.sub( k ) ).toVar();
		const j = vec2( h22( ic, add( 310., fi.mul( 7. ) ).add( mod( k, 97. ) ) ) ).toVar();

		If( fract( j.x.mul( 7.7 ).add( j.y.mul( 3.3 ) ) ).greaterThan( uOp.x.mul( 1.15 ) ), () => {

			Continue();

		} );

		const e = vec2( fract( q ).sub( .5 ).sub( j.sub( .5 ).mul( .35 ) ).mul( c ) ).toVar();
		const d = float( length( e ).add( 1e-4 ) ).toVar();
		const x = float( d.sub( f.mul( c ).mul( .34 ) ).div( add( .008, mul( .006, f ) ) ) ).toVar();
		g.addAssign( e.div( d ).mul( cos( x.mul( 1.9 ) ) ).mul( exp( x.negate().mul( x ).mul( .55 ) ) ).mul( sub( 1., f ) ).mul( sub( 1., f ) ) );

	} );

	return vec4( g.mul( .5 ).add( .5 ), 0., 1. );

}, { u: 'vec2', return: 'vec4' } );
