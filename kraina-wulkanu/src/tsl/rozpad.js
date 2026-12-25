/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, mul, vec2, float, max, sub, pow, add, min, abs, clamp, If, sin, step, vec4, dot, length, smoothstep, floor, Loop, mod, vec3, normalize } from 'three/tsl';
import { vn, h2 } from './szum.js';


/* linia peknieta w czterech skalach */

export const rzF = /*@__PURE__*/ Fn( ( [ u, s ] ) => {

	return mul( 62., vn( vec2( u.div( 135. ), s ) ).sub( .5 ) ).add( mul( 24., vn( vec2( u.div( 41. ), s.add( 1. ) ) ).sub( .5 ) ) ).add( mul( 8., vn( vec2( u.div( 13. ), s.add( 2. ) ) ).sub( .5 ) ) ).add( mul( 2.2, vn( vec2( u.div( 4.1 ), s.add( 3. ) ) ).sub( .5 ) ) );

}, { u: 'float', s: 'float', return: 'float' } );

/* jedna szczelina: odleglosc od krawedzi (ujemna w srodku), polowa szerokosci, zaglebienie, odchylenie od osi */

export const rzE = /*@__PURE__*/ Fn( ( [ p, u, v, L, W, s ] ) => {

	const t = float( max( sub( 1., u.mul( u ).div( L.mul( L ) ) ), 0. ) ).toVar();
	const c = float( v.sub( rzF( u, s ) ) ).toVar();
	const hw = float( W.mul( pow( t, .6 ) ).mul( add( .26, mul( .95, vn( vec2( u.div( 47. ), s.add( 5. ) ) ) ) ).add( mul( .35, vn( vec2( u.div( 15. ), s.add( 6. ) ) ) ) ) ) ).toVar();
	const n = float( vn( p.div( 5.5 ) ).sub( .5 ).mul( 3. ).add( vn( p.div( 1.9 ) ).sub( .5 ).mul( 1.3 ) ).add( vn( p.div( .6 ) ).sub( .5 ).mul( .4 ) ).mul( min( hw.div( 2.5 ), 1. ) ) ).toVar();
	const x = float( abs( c ).sub( hw ).sub( n ) ).toVar();
	const lw = float( add( 1.6, mul( 1.5, hw ).mul( add( .5, vn( p.div( 17. ).add( 3. ) ) ) ) ) ).toVar(), ld = float( mul( .40, min( hw, 6. ) ) ).toVar();
	const k = float( clamp( sub( 1., x.div( lw ) ), 0., 1. ) ).toVar();
	const z = float( ld.negate().mul( k ).mul( k ) ).toVar();

	If( x.lessThan( 0. ), () => {

		const d = float( x.negate() ).toVar();
		d.addAssign( mul( .22, sin( d.mul( 2.9 ).add( mul( 6., vn( vec2( u.div( 9. ), s ) ) ) ) ) ) );
		z.assign( ld.negate().sub( max( d, 0. ).mul( add( 3.4, mul( 2.6, vn( vec2( u.div( 7. ), s.add( 9. ).add( step( 0., c ).mul( 4. ) ) ) ) ) ) ) ) );

	} );

	return vec4( x, hw, z, c );

}, { p: 'vec2', u: 'float', v: 'float', L: 'float', W: 'float', s: 'float', return: 'vec4' } );

/* najglebsza z nich w punkcie; w = numer */

export const rzQ = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const o = vec4( 1e3, 0., 0., 0. ).toVar(), e = vec4( 0. ).toVar();
	const d = vec2( 0. ).toVar();
	const a = float( 0. ).toVar(), b = float( 0. ).toVar();
	d.assign( p.sub( vec2( 6500., - 10600. ) ) );
	a.assign( dot( d, vec2( 0.438371, 0.898794 ) ) );
	b.assign( dot( d, vec2( - 0.898794, 0.438371 ) ) );

	If( abs( a ).lessThan( 1300. ).and( abs( b ).lessThan( 78. ) ), () => {

		e.assign( rzE( p, a, b, 1300., 6.2, 3. ) );

		If( e.x.lessThan( o.x ), () => {

			o.assign( vec4( e.xyz, o.w ) );

		} );

		If( e.z.lessThan( o.z ), () => {

			o.z.assign( e.z );

		} );

		o.w.assign( e.w );

	} );

	d.assign( p.sub( vec2( 6893., - 10520. ) ) );
	a.assign( dot( d, vec2( 0.951057, 0.309017 ) ) );
	b.assign( dot( d, vec2( - 0.309017, 0.951057 ) ) );

	If( abs( a ).lessThan( 330. ).and( abs( b ).lessThan( 78. ) ), () => {

		e.assign( rzE( p, a, b, 330., 2.6, 17. ) );

		If( e.x.lessThan( o.x ), () => {

			o.assign( vec4( e.xyz, o.w ) );

		} );

		If( e.z.lessThan( o.z ), () => {

			o.z.assign( e.z );

		} );

	} );

	d.assign( p.sub( vec2( 6240., - 10950. ) ) );
	a.assign( dot( d, vec2( - 0.469472, 0.882948 ) ) );
	b.assign( dot( d, vec2( - 0.882948, - 0.469472 ) ) );

	If( abs( a ).lessThan( 260. ).and( abs( b ).lessThan( 78. ) ), () => {

		e.assign( rzE( p, a, b, 260., 2.1, 29. ) );

		If( e.x.lessThan( o.x ), () => {

			o.assign( vec4( e.xyz, o.w ) );

		} );

		If( e.z.lessThan( o.z ), () => {

			o.z.assign( e.z );

		} );

	} );

	d.assign( p.sub( vec2( 6600., - 10130. ) ) );
	a.assign( dot( d, vec2( - 0.241922, 0.970296 ) ) );
	b.assign( dot( d, vec2( - 0.970296, - 0.241922 ) ) );

	If( abs( a ).lessThan( 210. ).and( abs( b ).lessThan( 78. ) ), () => {

		e.assign( rzE( p, a, b, 210., 1.7, 43. ) );

		If( e.x.lessThan( o.x ), () => {

			o.assign( vec4( e.xyz, o.w ) );

		} );

		If( e.z.lessThan( o.z ), () => {

			o.z.assign( e.z );

		} );

	} );

	return o;

}, { p: 'vec2', return: 'vec4' } );

export const rzH = /*@__PURE__*/ Fn( ( [ p ] ) => {

	return rzQ( p ).z;

}, { p: 'vec2', return: 'float' } );

/* spekana ziemia: udzial w punkcie (gruntu nie zmienia, jest wyrownany) */

export const spM = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const d = vec2( p.sub( vec2( 4300., - 10250. ) ) ).toVar();
	const l = float( length( d ) ).toVar();

	If( l.greaterThan( 429. ), () => {

		return 0.;

	} );

	return smoothstep( 330., 264., l.add( mul( 90., vn( d.mul( .011 ).add( 3. ) ).sub( .5 ) ) ).add( mul( 26., vn( d.mul( .05 ) ).sub( .5 ) ) ) );

}, { p: 'vec2', return: 'float' } );

/* plyty: odleglosc od najblizszej szczeliny i numer plyty */

export const spV = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const c = vec2( floor( p ) ).toVar(), f = vec2( p.sub( c ) ).toVar();
	const r1 = vec2( 9. ).toVar(), r2 = vec2( 9. ).toVar();
	const a = float( 99. ).toVar(), b = float( 99. ).toVar(), id = float( 0. ).toVar();

	Loop( { start: 0, end: 3, name: 'j' }, ( { j } ) => {

		Loop( 3, ( { i } ) => {

			const g = vec2( float( i ).sub( 1. ), float( j ).sub( 1. ) ).toVar();
			const e = vec2( mod( c.add( g ), 2048. ) ).toVar();
			const o = vec2( g.add( vec2( h2( e.add( .5 ) ), h2( e.yx.add( 17.3 ) ) ).mul( .86 ) ).add( .07 ).sub( f ) ).toVar();
			const l = float( dot( o, o ) ).toVar();

			If( l.lessThan( a ), () => {

				b.assign( a );
				r2.assign( r1 );
				a.assign( l );
				r1.assign( o );
				id.assign( h2( e.add( 41.7 ) ) );

			} ).ElseIf( l.lessThan( b ), () => {

				b.assign( l );
				r2.assign( o );

			} );

		} );

	} );

	return vec3( dot( mul( .5, r1.add( r2 ) ), normalize( r2.sub( r1 ).add( vec2( 1e-5 ) ) ) ), id, a );

}, { p: 'vec2', return: 'vec3' } );

/* wysokosc powierzchni w metrach: 0 na plycie, do -0,16 w szczelinie; brzegi plyt lekko podniesione */

export const spH = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.add( mul( .11, vec2( vn( p.mul( 2.1 ) ), vn( p.mul( 2.1 ).add( 7. ) ) ).sub( .5 ) ) ) ).toVar();
	const a = vec3( spV( q.div( .56 ) ) ).toVar();
	const w = float( add( .020, mul( .030, vn( p.mul( .31 ) ) ) ) ).toVar();
	const d = float( a.x.mul( .56 ) ).toVar();
	const h = float( float( - .16 ).mul( sub( 1., smoothstep( w.mul( .45 ), w.mul( 1.25 ), d ) ) ).add( mul( .013, smoothstep( .15, .03, d ) ).mul( smoothstep( w, w.mul( 1.8 ), d ) ) ) ).toVar();
	const b = vec3( spV( q.div( .17 ).add( 31. ) ) ).toVar();
	h.subAssign( mul( .020, sub( 1., smoothstep( .004, .013, b.x.mul( .17 ) ) ) ).mul( smoothstep( .35, .65, vn( p.mul( .9 ).add( 4. ) ) ) ) );

	return h.add( mul( .006, vn( p.mul( 17. ) ).sub( .5 ) ) );

}, { p: 'vec2', return: 'float' } );
